import { randomUUID } from 'node:crypto'
import { fileTypeFromBuffer } from 'file-type'
import sharp from 'sharp'
import { AppError } from '@/lib/errors'
import { MEDIA_SPECS, type MediaKind } from './types'

export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
export const MAX_INPUT_WIDTH = 10_000
export const MAX_INPUT_HEIGHT = 10_000
export const MAX_INPUT_PIXELS = 40_000_000

export type ProcessedImage = {
  key: string
  buffer: Buffer
  contentType: 'image/webp'
  width: number
  height: number
  size: number
}

/**
 * Valide un fichier image par signature binaire, vérifie taille et dimensions,
 * ré-encode en WebP optimisé sans métadonnées EXIF, et génère un nom UUID sûr.
 */
export async function processUploadedImage(
  input: Buffer,
  kind: MediaKind,
  maxBytes: number,
): Promise<ProcessedImage> {
  if (input.byteLength === 0) {
    throw new AppError('VALIDATION', 'Le fichier envoyé est vide.')
  }
  if (input.byteLength > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(1).replace('.0', '')
    throw new AppError('VALIDATION', `Le fichier dépasse la taille maximale autorisée (${maxMb} Mo).`)
  }

  const detected = await fileTypeFromBuffer(input)
  if (!detected || !ALLOWED_IMAGE_MIMES.has(detected.mime)) {
    throw new AppError(
      'VALIDATION',
      'Format de fichier non autorisé. Utilisez uniquement JPEG, PNG, WebP ou AVIF.',
    )
  }

  let width: number | undefined
  let height: number | undefined
  try {
    const metadata = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' }).metadata()
    width = metadata.width
    height = metadata.height
  } catch {
    throw new AppError('VALIDATION', 'Le fichier image est corrompu ou illisible.')
  }

  if (
    !width ||
    !height ||
    width <= 0 ||
    height <= 0 ||
    width > MAX_INPUT_WIDTH ||
    height > MAX_INPUT_HEIGHT
  ) {
    throw new AppError(
      'VALIDATION',
      `Les dimensions de l’image dépassent la limite autorisée (${MAX_INPUT_WIDTH} × ${MAX_INPUT_HEIGHT} px max).`,
    )
  }

  const spec = MEDIA_SPECS[kind]
  try {
    // `.rotate()` applique l'orientation EXIF avant la suppression complète des métadonnées.
    // Sans `.withMetadata()`, Sharp supprime EXIF, GPS, XMP et commentaires.
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' })
      .rotate()
      .resize({
        width: spec.maxWidth,
        height: spec.maxHeight,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: spec.quality })
      .toBuffer({ resolveWithObject: true })

    return {
      key: `${spec.folder}/${randomUUID()}.webp`,
      buffer: data,
      contentType: 'image/webp',
      width: info.width,
      height: info.height,
      size: info.size,
    }
  } catch {
    throw new AppError('VALIDATION', 'Impossible de traiter cette image.')
  }
}

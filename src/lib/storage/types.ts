export const MEDIA_FOLDERS = ['brands', 'thumbnails', 'photos'] as const
export type MediaFolder = (typeof MEDIA_FOLDERS)[number]

export type MediaKind = 'logo' | 'thumbnail' | 'photo'

export const MEDIA_SPECS: Record<
  MediaKind,
  { folder: MediaFolder; maxWidth: number; maxHeight: number; quality: number; label: string }
> = {
  logo: { folder: 'brands', maxWidth: 600, maxHeight: 600, quality: 88, label: 'Logo de marque' },
  thumbnail: { folder: 'thumbnails', maxWidth: 1080, maxHeight: 1920, quality: 84, label: 'Miniature' },
  photo: { folder: 'photos', maxWidth: 1600, maxHeight: 1600, quality: 85, label: 'Photo' },
}

const SAFE_KEY_PATTERN =
  /^(brands|thumbnails|photos)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/

/**
 * Valide strictement une clé de média (`<dossier>/<uuid>.webp`).
 * Rejette toute tentative de traversée de chemin (`..`, `\`, octets nuls, etc.).
 */
export function parseSafeMediaKey(input: string | readonly string[]): string | null {
  const raw = Array.isArray(input) ? input.join('/') : input
  if (typeof raw !== 'string' || raw.includes('\0') || raw.includes('\\') || raw.includes('..')) {
    return null
  }
  const normalized = raw.replace(/^\/+/, '')
  return SAFE_KEY_PATTERN.test(normalized) ? normalized : null
}

export interface StorageDriver {
  readonly kind: 'local' | 's3'
  put(key: string, body: Buffer, contentType: string): Promise<string>
  get(key: string): Promise<{ body: Buffer; contentType: string } | null>
  exists(key: string): Promise<boolean>
  delete(key: string): Promise<void>
  publicUrl(key: string): string
  keyFromUrl(url: string): string | null
}

import { fileTypeFromBuffer } from 'file-type'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { AppError } from '@/lib/errors'
import { processUploadedImage } from '@/lib/storage/process-image'
import { parseSafeMediaKey } from '@/lib/storage/types'

const FIVE_MB = 5 * 1024 * 1024

describe('parseSafeMediaKey', () => {
  it('accepte une clé UUID valide et rejette toute traversée de chemin', () => {
    const valid = 'brands/550e8400-e29b-41d4-a716-446655440000.webp'
    expect(parseSafeMediaKey(valid)).toBe(valid)
    expect(parseSafeMediaKey(['thumbnails', '550e8400-e29b-41d4-a716-446655440000.webp'])).toBe(
      'thumbnails/550e8400-e29b-41d4-a716-446655440000.webp',
    )

    expect(parseSafeMediaKey('../.env')).toBeNull()
    expect(parseSafeMediaKey('brands/../.env')).toBeNull()
    expect(parseSafeMediaKey('brands\\550e8400-e29b-41d4-a716-446655440000.webp')).toBeNull()
    expect(parseSafeMediaKey('brands/not-a-uuid.webp')).toBeNull()
    expect(parseSafeMediaKey('unknown/550e8400-e29b-41d4-a716-446655440000.webp')).toBeNull()
    expect(parseSafeMediaKey('brands/550e8400-e29b-41d4-a716-446655440000.png\0')).toBeNull()
  })
})

describe('processUploadedImage', () => {
  it('ré-encode une image JPEG avec EXIF en WebP sans EXIF et génère un nom UUID imprévisible', async () => {
    const jpegWithExif = await sharp({
      create: { width: 1200, height: 800, channels: 3, background: { r: 36, g: 64, b: 47 } },
    })
      .jpeg({ quality: 90 })
      .withMetadata({
        exif: {
          IFD0: {
            ImageDescription: 'SECRET_GPS_TAG_12345',
            Make: 'LeenaCamera',
          },
        },
      })
      .toBuffer()

    expect(jpegWithExif.toString('latin1')).toContain('SECRET_GPS_TAG_12345')

    const a = await processUploadedImage(jpegWithExif, 'logo', FIVE_MB)
    const b = await processUploadedImage(jpegWithExif, 'logo', FIVE_MB)

    expect(a.key).toMatch(/^brands\/[0-9a-f-]{36}\.webp$/)
    expect(b.key).not.toBe(a.key)
    expect(a.width).toBe(600)
    expect(a.height).toBe(400) // proportions conservées (1200x800 -> 600x400)

    const detected = await fileTypeFromBuffer(a.buffer)
    expect(detected?.mime).toBe('image/webp')

    const outMeta = await sharp(a.buffer).metadata()
    expect(outMeta.exif).toBeUndefined()
    expect(a.buffer.toString('latin1')).not.toContain('SECRET_GPS_TAG_12345')
  })

  it('refuse un exécutable (.exe) renommé en .jpg', async () => {
    const fakeJpg = Buffer.from('MZ\x90\x00\x03\x00\x00\x00This program cannot be run in DOS mode')
    await expect(processUploadedImage(fakeJpg, 'thumbnail', FIVE_MB)).rejects.toBeInstanceOf(AppError)
  })

  it('refuse un fichier SVG potentiellement dangereux', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
    await expect(processUploadedImage(svg, 'logo', FIVE_MB)).rejects.toBeInstanceOf(AppError)
  })

  it('refuse une image corrompue', async () => {
    const validPng = await sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 244, g: 237, b: 226 } },
    })
      .png()
      .toBuffer()
    const corrupted = validPng.subarray(0, 32)
    await expect(processUploadedImage(corrupted, 'thumbnail', FIVE_MB)).rejects.toBeInstanceOf(AppError)
  })

  it('refuse un fichier dépassant la taille maximale', async () => {
    const png = await sharp({
      create: { width: 200, height: 200, channels: 3, background: { r: 10, g: 20, b: 30 } },
    })
      .png()
      .toBuffer()
    await expect(processUploadedImage(png, 'thumbnail', 100)).rejects.toThrow(/taille maximale/i)
  })

  it('refuse des dimensions excessives (> 10 000 px)', async () => {
    const oversized = await sharp({
      create: { width: 10_005, height: 10, channels: 3, background: { r: 10, g: 20, b: 30 } },
    })
      .png()
      .toBuffer()
    await expect(processUploadedImage(oversized, 'photo', FIVE_MB)).rejects.toThrow(/dimensions/i)
  })
})

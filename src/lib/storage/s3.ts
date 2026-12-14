import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { AppError } from '@/lib/errors'
import { parseSafeMediaKey, type StorageDriver } from './types'

export type S3DriverConfig = {
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  publicBaseUrl: string
}

export class S3StorageDriver implements StorageDriver {
  readonly kind = 's3' as const
  private readonly client: S3Client
  private readonly bucket: string
  private readonly publicBaseUrl: string

  constructor(config: S3DriverConfig) {
    this.bucket = config.bucket
    this.publicBaseUrl = config.publicBaseUrl.replace(/\/+$/, '')
    this.client = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
  }

  publicUrl(key: string): string {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) throw new AppError('VALIDATION', 'Chemin de média invalide.')
    return `${this.publicBaseUrl}/${safeKey}`
  }

  keyFromUrl(url: string): string | null {
    const prefix = `${this.publicBaseUrl}/`
    if (!url.startsWith(prefix)) return null
    return parseSafeMediaKey(url.slice(prefix.length))
  }

  async put(key: string, body: Buffer, contentType: string): Promise<string> {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) throw new AppError('VALIDATION', 'Chemin de média invalide.')
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    )
    return this.publicUrl(safeKey)
  }

  async get(key: string): Promise<{ body: Buffer; contentType: string } | null> {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) return null
    try {
      const res = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: safeKey }))
      if (!res.Body) return null
      const bytes = await res.Body.transformToByteArray()
      return { body: Buffer.from(bytes), contentType: res.ContentType || 'image/webp' }
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
      if (status === 404) return null
      throw error
    }
  }

  async exists(key: string): Promise<boolean> {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) return false
    try {
      await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: safeKey }))
      return true
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
      if (status === 404) return false
      throw error
    }
  }

  async delete(key: string): Promise<void> {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) return
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: safeKey }))
  }
}

import 'server-only'
import { getEnv } from '@/lib/env'
import { LocalStorageDriver } from './local'
import { S3StorageDriver } from './s3'
import type { StorageDriver } from './types'

const globalForStorage = globalThis as unknown as { __leenaglowStorage?: StorageDriver }

export function getStorageDriver(): StorageDriver {
  if (!globalForStorage.__leenaglowStorage) {
    const env = getEnv()
    if (env.STORAGE_DRIVER === 's3') {
      globalForStorage.__leenaglowStorage = new S3StorageDriver({
        endpoint: env.S3_ENDPOINT!,
        region: env.S3_REGION,
        bucket: env.S3_BUCKET!,
        accessKeyId: env.S3_ACCESS_KEY_ID!,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
        publicBaseUrl: env.S3_PUBLIC_BASE_URL!,
      })
    } else {
      globalForStorage.__leenaglowStorage = new LocalStorageDriver(env.UPLOAD_LOCAL_DIR)
    }
  }
  return globalForStorage.__leenaglowStorage
}

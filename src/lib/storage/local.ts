import { access, mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { AppError } from '@/lib/errors'
import { parseSafeMediaKey, type StorageDriver } from './types'

const MEDIA_ROUTE_PREFIX = '/api/media/'

export class LocalStorageDriver implements StorageDriver {
  readonly kind = 'local' as const
  private readonly rootDir: string
  private readonly rootWithSep: string

  constructor(baseDir: string) {
    this.rootDir = path.resolve(baseDir)
    this.rootWithSep = this.rootDir.endsWith(path.sep) ? this.rootDir : this.rootDir + path.sep
  }

  private resolveSafePath(key: string): string {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) {
      throw new AppError('VALIDATION', 'Chemin de média invalide.')
    }
    const target = path.resolve(this.rootDir, safeKey)
    if (!target.startsWith(this.rootWithSep)) {
      throw new AppError('VALIDATION', 'Chemin de média invalide.')
    }
    return target
  }

  publicUrl(key: string): string {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) throw new AppError('VALIDATION', 'Chemin de média invalide.')
    return `${MEDIA_ROUTE_PREFIX}${safeKey}`
  }

  keyFromUrl(url: string): string | null {
    if (!url.startsWith(MEDIA_ROUTE_PREFIX)) return null
    return parseSafeMediaKey(url.slice(MEDIA_ROUTE_PREFIX.length))
  }

  async put(key: string, body: Buffer, contentType: string): Promise<string> {
    void contentType
    const target = this.resolveSafePath(key)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, body)
    return this.publicUrl(key)
  }

  async get(key: string): Promise<{ body: Buffer; contentType: string } | null> {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) return null
    const target = this.resolveSafePath(safeKey)
    try {
      const body = await readFile(target)
      return { body, contentType: 'image/webp' }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }

  async exists(key: string): Promise<boolean> {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) return false
    const target = this.resolveSafePath(safeKey)
    try {
      await access(target)
      return true
    } catch {
      return false
    }
  }

  async delete(key: string): Promise<void> {
    const safeKey = parseSafeMediaKey(key)
    if (!safeKey) return
    const target = this.resolveSafePath(safeKey)
    try {
      await unlink(target)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
}

import { getEnv } from '@/lib/env'
import { getStorageDriver } from '@/lib/storage'
import { parseSafeMediaKey } from '@/lib/storage/types'

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  if (getEnv().STORAGE_DRIVER !== 'local') {
    return new Response('Not found', { status: 404 })
  }

  const { path: segments } = await context.params
  const safeKey = parseSafeMediaKey(segments)
  if (!safeKey) {
    return new Response('Not found', { status: 404 })
  }

  const media = await getStorageDriver().get(safeKey)
  if (!media) {
    return new Response('Not found', { status: 404 })
  }

  return new Response(new Uint8Array(media.body), {
    status: 200,
    headers: {
      'Content-Type': media.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}

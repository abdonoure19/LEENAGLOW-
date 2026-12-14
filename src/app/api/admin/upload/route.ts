import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/guard'
import { getDb } from '@/lib/db/client'
import { getEnv } from '@/lib/env'
import { AppError, GENERIC_ERROR_MESSAGE } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { getStorageDriver } from '@/lib/storage'
import { processUploadedImage } from '@/lib/storage/process-image'
import { deleteMediaIfUnreferenced } from '@/lib/storage/references'
import type { MediaKind } from '@/lib/storage/types'

const NO_STORE_HEADERS = { 'Cache-Control': 'private, no-store, max-age=0' }
const kindSchema = z.enum(['logo', 'thumbnail', 'photo']).default('thumbnail')
const deleteBodySchema = z.object({ url: z.string().trim().min(1).max(512) })

function errorStatus(error: AppError): number {
  switch (error.code) {
    case 'UNAUTHORIZED':
      return 401
    case 'FORBIDDEN':
      return 403
    case 'VALIDATION':
      return 400
    case 'CONFLICT':
      return 409
    case 'NOT_FOUND':
      return 404
    default:
      return 500
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin()

    const formData = await request.formData()
    const rawKind = formData.get('kind')
    const kindParsed = kindSchema.safeParse(typeof rawKind === 'string' && rawKind !== '' ? rawKind : undefined)
    if (!kindParsed.success) {
      return NextResponse.json({ error: 'Type de média invalide.' }, { status: 400, headers: NO_STORE_HEADERS })
    }
    const kind: MediaKind = kindParsed.data

    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Aucun fichier reçu.' }, { status: 400, headers: NO_STORE_HEADERS })
    }

    const env = getEnv()
    if (file.size > env.UPLOAD_MAX_BYTES) {
      const maxMb = (env.UPLOAD_MAX_BYTES / (1024 * 1024)).toFixed(1).replace('.0', '')
      return NextResponse.json(
        { error: `Le fichier dépasse la taille maximale autorisée (${maxMb} Mo).` },
        { status: 400, headers: NO_STORE_HEADERS },
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const processed = await processUploadedImage(buffer, kind, env.UPLOAD_MAX_BYTES)
    const url = await getStorageDriver().put(processed.key, processed.buffer, processed.contentType)

    return NextResponse.json(
      {
        url,
        width: processed.width,
        height: processed.height,
        size: processed.size,
        contentType: processed.contentType,
      },
      { status: 201, headers: NO_STORE_HEADERS },
    )
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.publicMessage },
        { status: errorStatus(error), headers: NO_STORE_HEADERS },
      )
    }
    logger.error('POST /api/admin/upload', error)
    return NextResponse.json({ error: GENERIC_ERROR_MESSAGE }, { status: 500, headers: NO_STORE_HEADERS })
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin()
    const json: unknown = await request.json().catch(() => null)
    const parsed = deleteBodySchema.safeParse(json)
    if (!parsed.success) {
      return NextResponse.json({ error: 'URL de média invalide.' }, { status: 400, headers: NO_STORE_HEADERS })
    }

    const result = await deleteMediaIfUnreferenced(getDb(), getStorageDriver(), parsed.data.url)
    if (!result.deleted && result.reason === 'still_referenced') {
      return NextResponse.json(
        { error: 'Ce média est encore utilisé par une marque ou un contenu.' },
        { status: 409, headers: NO_STORE_HEADERS },
      )
    }

    return NextResponse.json({ ok: true, deleted: result.deleted }, { status: 200, headers: NO_STORE_HEADERS })
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.publicMessage },
        { status: errorStatus(error), headers: NO_STORE_HEADERS },
      )
    }
    logger.error('DELETE /api/admin/upload', error)
    return NextResponse.json({ error: GENERIC_ERROR_MESSAGE }, { status: 500, headers: NO_STORE_HEADERS })
  }
}

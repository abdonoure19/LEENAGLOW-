import { sql } from 'drizzle-orm'
import { connection } from 'next/server'
import { getDb } from '@/lib/db/client'
import { logger } from '@/lib/logger'

/** Vérification de disponibilité (supervision, hébergeur). Aucune donnée sensible renvoyée. */
export async function GET() {
  await connection()
  try {
    await getDb().execute(sql`select 1`)
    return Response.json({ status: 'ok', database: 'ok' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    logger.error('health', error)
    return Response.json({ status: 'degraded', database: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}

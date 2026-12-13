import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import postgres from 'postgres'
import { getEnv } from '../env'
import * as schema from './schema'

export type Schema = typeof schema
/** Type commun aux pilotes (postgres-js en app, PGlite en tests). */
export type Database = PgDatabase<PgQueryResultHKT, Schema>

type Client = { db: PostgresJsDatabase<Schema>; sql: postgres.Sql }

// Conservé sur globalThis pour ne pas ouvrir un nouveau pool à chaque
// rechargement à chaud en développement.
const globalForDb = globalThis as unknown as { __leenaglowDb?: Client }

export function createClient(url: string, max: number): Client {
  const sql = postgres(url, {
    max,
    idle_timeout: 20,
    connect_timeout: 10,
    // Pas de requêtes préparées nommées : compatible avec les poolers
    // (PgBouncer, Neon) et avec le multiplexeur PGlite de développement.
    prepare: false,
    onnotice: () => {},
  })
  return { sql, db: drizzle(sql, { schema }) }
}

export function getClient(): Client {
  if (!globalForDb.__leenaglowDb) {
    const env = getEnv()
    globalForDb.__leenaglowDb = createClient(env.DATABASE_URL, env.DATABASE_MAX_CONNECTIONS)
  }
  return globalForDb.__leenaglowDb
}

export function getDb(): Database {
  return getClient().db
}

export async function closeDb(): Promise<void> {
  const client = globalForDb.__leenaglowDb
  if (client) {
    globalForDb.__leenaglowDb = undefined
    await client.sql.end({ timeout: 5 })
  }
}

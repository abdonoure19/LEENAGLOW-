import 'dotenv/config'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { closeDb, getClient } from '../src/lib/db/client'

async function main() {
  const { db } = getClient()
  console.log('Application des migrations…')
  await migrate(db, { migrationsFolder: './drizzle' })
  console.log('Migrations appliquées.')
}

main()
  .catch((error: unknown) => {
    console.error('Échec des migrations :', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(closeDb)

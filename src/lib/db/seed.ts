import { count } from 'drizzle-orm'
import type { Database } from './client'
import { brands, settings, statistics, statisticsHistory } from './schema'
import { INITIAL_BRANDS, INITIAL_SETTINGS, INITIAL_STATISTICS } from './seed-data'

export type SeedReport = {
  brandsInserted: number
  statisticsInserted: boolean
  settingsInserted: boolean
}

/**
 * Initialisation idempotente : peut être relancée sans risque.
 * - Les marques ne sont créées que si la table est vide (premier lancement).
 *   Une marque supprimée ensuite par Leena n'est donc jamais recréée.
 * - Les statistiques et paramètres ne sont créés que s'ils n'existent pas :
 *   les valeurs mises à jour depuis le dashboard ne sont jamais écrasées.
 */
export async function seedDatabase(db: Database): Promise<SeedReport> {
  return db.transaction(async (tx) => {
    const report: SeedReport = { brandsInserted: 0, statisticsInserted: false, settingsInserted: false }

    const [brandCount] = await tx.select({ n: count() }).from(brands)
    if ((brandCount?.n ?? 0) === 0) {
      const inserted = await tx
        .insert(brands)
        .values(INITIAL_BRANDS.map((b, i) => ({ ...b, displayOrder: (i + 1) * 10, isActive: true })))
        .onConflictDoNothing({ target: brands.slug })
        .returning({ id: brands.id })
      report.brandsInserted = inserted.length
    }

    const insertedStats = await tx
      .insert(statistics)
      .values({ id: 1, ...INITIAL_STATISTICS })
      .onConflictDoNothing({ target: statistics.id })
      .returning({ id: statistics.id })
    if (insertedStats.length > 0) {
      report.statisticsInserted = true
      const { updatedAt, ...values } = INITIAL_STATISTICS
      await tx.insert(statisticsHistory).values({ ...values, recordedAt: updatedAt })
    }

    const insertedSettings = await tx
      .insert(settings)
      .values({ id: 1, ...INITIAL_SETTINGS })
      .onConflictDoNothing({ target: settings.id })
      .returning({ id: settings.id })
    report.settingsInserted = insertedSettings.length > 0

    return report
  })
}

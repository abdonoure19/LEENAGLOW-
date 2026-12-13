import 'dotenv/config'
import { closeDb, getDb } from '../src/lib/db/client'
import { seedDatabase } from '../src/lib/db/seed'

async function main() {
  const report = await seedDatabase(getDb())
  console.log('Initialisation terminée :')
  console.log(`  - marques créées : ${report.brandsInserted}${report.brandsInserted === 0 ? ' (déjà présentes, rien modifié)' : ''}`)
  console.log(`  - statistiques : ${report.statisticsInserted ? 'créées (relevé du 13/12/2026)' : 'déjà présentes, non modifiées'}`)
  console.log(`  - paramètres : ${report.settingsInserted ? 'créés' : 'déjà présents, non modifiés'}`)
}

main()
  .catch((error: unknown) => {
    console.error("Échec de l'initialisation :", error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(closeDb)

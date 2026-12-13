// Lancé par pglite-server (playwright.config.ts) : prépare la base e2e,
// construit l'application dans .next-e2e puis la sert sur le port demandé.
import { execSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'

const port = process.argv[2] ?? '3100'
process.env.BETTER_AUTH_SECRET ??= randomBytes(32).toString('hex')
const run = (cmd) => execSync(cmd, { stdio: 'inherit', shell: true })

run('npm run e2e:prepare')
run('npx next build')
run('npx tsx scripts/e2e-fixtures.ts --after-build')

const server = spawn(`npx next start -p ${port}`, { stdio: 'inherit', shell: true })
const stop = () => server.kill()
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
server.on('exit', (code) => process.exit(code ?? 0))

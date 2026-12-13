import 'dotenv/config'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { resetAdminPassword } from '../src/lib/auth/admin-users'
import { closeDb, getDb } from '../src/lib/db/client'

async function promptHidden(question: string): Promise<string> {
  if (!stdin.isTTY) {
    throw new Error('Ce script doit être exécuté dans un terminal interactif (TTY).')
  }
  const rl = createInterface({ input: stdin, output: stdout, terminal: true })
  try {
    stdout.write(question)
    stdin.setRawMode(true)
    let value = ''
    for await (const chunk of stdin) {
      const str = chunk.toString('utf8')
      for (const ch of str) {
        if (ch === '\r' || ch === '\n') {
          stdout.write('\n')
          return value
        }
        if (ch === '\u0003') {
          stdout.write('\n')
          throw new Error('Annulé par l’utilisateur.')
        }
        if (ch === '\u007f' || ch === '\b') {
          if (value.length > 0) value = value.slice(0, -1)
        } else {
          value += ch
        }
      }
    }
    return value
  } finally {
    if (stdin.isTTY) stdin.setRawMode(false)
    rl.close()
  }
}

async function main() {
  const rl = createInterface({ input: stdin, output: stdout })
  let email = ''
  try {
    email = await rl.question('Email du compte à réinitialiser : ')
  } finally {
    rl.close()
  }

  const password = await promptHidden('Nouveau mot de passe (12 caractères minimum) : ')
  const confirm = await promptHidden('Confirmer le mot de passe : ')
  if (password !== confirm) {
    throw new Error('Les deux mots de passe ne correspondent pas.')
  }

  const updated = await resetAdminPassword(getDb(), { email, password })
  console.log(`Mot de passe mis à jour et sessions révoquées pour ${updated.email}.`)
}

main()
  .catch((error: unknown) => {
    console.error('Échec de réinitialisation :', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(closeDb)

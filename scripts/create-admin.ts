import 'dotenv/config'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { createAdminUser } from '../src/lib/auth/admin-users'
import { closeDb, getDb } from '../src/lib/db/client'

async function promptHidden(question: string): Promise<string> {
  if (!stdin.isTTY) {
    throw new Error('Ce script doit être exécuté dans un terminal interactif (TTY).')
  }
  try {
    stdout.write(question)
    // Masque la saisie caractère par caractère en mode raw.
    stdin.setRawMode(true)
    stdin.resume()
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
    stdin.pause()
  }
}

function readArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag)
  return idx !== -1 ? process.argv[idx + 1] : undefined
}

async function main() {
  let email = readArg('--email') ?? ''
  let name = readArg('--name') ?? ''
  let password = readArg('--password') ?? ''

  if (!email || !name) {
    const rl = createInterface({ input: stdin, output: stdout })
    try {
      if (!email) email = await rl.question('Email administratrice : ')
      if (!name) name = await rl.question('Nom affiché (défaut : Leena) : ')
    } finally {
      rl.close()
    }
  }

  if (!password) {
    password = await promptHidden('Mot de passe (12 caractères minimum) : ')
    const confirm = await promptHidden('Confirmer le mot de passe : ')
    if (password !== confirm) {
      throw new Error('Les deux mots de passe ne correspondent pas.')
    }
  }

  const created = await createAdminUser(getDb(), { email, name, password })
  console.log(`Compte administrateur créé : ${created.email} (rôle : ${created.role}).`)
}

main()
  .catch((error: unknown) => {
    console.error('Échec de création du compte :', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(closeDb)

/**
 * Journal serveur minimal. Les erreurs sont écrites avec leur contexte ;
 * aucune donnée saisie par un utilisateur ni aucun secret n'y est ajouté
 * volontairement. Un service externe pourra être branché ici plus tard.
 */
function describe(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}${error.stack ? `\n${error.stack}` : ''}`
  return String(error)
}

export const logger = {
  info(context: string, message: string) {
    console.info(`[leenaglow] ${context} — ${message}`)
  },
  warn(context: string, message: string) {
    console.warn(`[leenaglow] ${context} — ${message}`)
  },
  error(context: string, error: unknown) {
    console.error(`[leenaglow] ${context} — ${describe(error)}`)
  },
}

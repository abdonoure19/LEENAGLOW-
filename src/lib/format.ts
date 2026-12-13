/** Espace insécable : un nombre ou « 22,3 K » ne se coupe jamais en fin de ligne. */
export const NBSP = ' '

/** Entier en français : 9895 → « 9 895 » (espace insécable). */
export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  const digits = Math.trunc(Math.abs(value)).toString()
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
}

/** Écrit un nombre exprimé en dixièmes entiers : 223 → « 22,3 », 220 → « 22 ». */
function fromTenths(tenths: number): string {
  const int = Math.floor(tenths / 10)
  const dec = tenths % 10
  return dec === 0 ? formatInteger(int) : `${formatInteger(int)},${dec}`
}

/**
 * Format compact utilisé sur le site public (cahier §7.5) :
 *  - moins de 10 000 : nombre complet (9 895) ;
 *  - jusqu'au million : milliers avec une décimale (22,3 K ; 461,4 K) ;
 *  - au-delà : millions (1,2 M).
 * Toujours arrondi à l'inférieur pour ne jamais surévaluer une audience.
 */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value < 0) return '-' + formatCompact(-value)
  if (value < 10_000) return formatInteger(value)
  // Calcul en dixièmes entiers (pas de division flottante) et arrondi à l'inférieur.
  if (value < 1_000_000) return `${fromTenths(Math.floor(value / 100))}${NBSP}K`
  return `${fromTenths(Math.floor(value / 100_000))}${NBSP}M`
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Africa/Algiers',
})

/** Date longue en français, fuseau de l'Algérie : « 13 décembre 2026 ». */
export function formatDateLong(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return '—'
  return dateFormatter.format(d)
}

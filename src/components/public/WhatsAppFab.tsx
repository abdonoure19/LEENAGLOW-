import { buildWhatsAppUrl } from '@/lib/brief'
import { WhatsAppIcon } from './icons'
import styles from './WhatsAppFab.module.css'

/** Bouton WhatsApp flottant (cahier §5.11). Numéro issu des paramètres. */
export function WhatsAppFab({ number }: { number: string }) {
  return (
    <a className={styles.fab} href={buildWhatsAppUrl(number)} target="_blank" rel="noopener noreferrer">
      <WhatsAppIcon />
      <span className="visually-hidden">Écrire à Leena sur WhatsApp (nouvel onglet)</span>
    </a>
  )
}

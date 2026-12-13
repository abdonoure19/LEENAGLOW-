import Link from 'next/link'
import type { PublicSettings } from '@/lib/db/queries/public'
import { CopyButton } from './CopyButton'
import { InstagramIcon, MailIcon, PhoneIcon, TikTokIcon } from './icons'
import styles from './SiteFooter.module.css'

/** Contact et pied de page (cahier §5.10, §5.11). Coordonnées issues de la base. */
export function SiteFooter({ settings }: { settings: PublicSettings | null }) {
  const year = 2026
  return (
    <footer id="contact" className={styles.footer} aria-labelledby="contact-title">
      <div className="wrap">
        <div className={styles.grid}>
          <div>
            <span className={`kick ${styles.kick}`}>Contact</span>
            <h2 id="contact-title" className={styles.title}>
              Parlons de votre <em>prochain lancement.</em>
            </h2>
            <p className={`lead ${styles.lead}`}>Écrivez-moi sur WhatsApp, par email ou en message privé.</p>
          </div>
          {settings ? (
            <ul className={styles.channels}>
              <li>
                <span className={styles.icon}>
                  <PhoneIcon />
                </span>
                <div>
                  <small>Téléphone et WhatsApp</small>
                  <a href={`tel:+${settings.whatsappNumber}`}>{settings.contactPhone}</a>
                </div>
                <CopyButton value={`+${settings.whatsappNumber}`} label="le numéro" className={styles.copy} />
              </li>
              <li>
                <span className={styles.icon}>
                  <MailIcon />
                </span>
                <div>
                  <small>Email</small>
                  <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>
                </div>
                <CopyButton value={settings.contactEmail} label="l’adresse email" className={styles.copy} />
              </li>
              <li>
                <span className={styles.icon}>
                  <InstagramIcon />
                </span>
                <div>
                  <small>Instagram</small>
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">
                    {settings.instagramHandle}
                    <span className="visually-hidden"> (nouvel onglet)</span>
                  </a>
                </div>
              </li>
              <li>
                <span className={styles.icon}>
                  <TikTokIcon />
                </span>
                <div>
                  <small>TikTok</small>
                  <a href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer">
                    {settings.tiktokHandle}
                    <span className="visually-hidden"> (nouvel onglet)</span>
                  </a>
                </div>
              </li>
            </ul>
          ) : (
            <p className={styles.lead}>Les coordonnées sont momentanément indisponibles.</p>
          )}
        </div>
        <p className={styles.giant} aria-hidden="true">
          Leena<i>Glow</i>
        </p>
        <div className={styles.bottom}>
          <span>© {year} LeenaGlow · Créatrice UGC beauté, Algérie</span>
          <Link href="/#accueil">
            Retour en haut <span aria-hidden="true">↑</span>
          </Link>
        </div>
      </div>
    </footer>
  )
}

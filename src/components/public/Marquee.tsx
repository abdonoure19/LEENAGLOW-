import { SPECIALTIES } from '@/content/home'
import styles from './Marquee.module.css'

/** Bandeau défilant des spécialités. La liste lisible est fournie aux lecteurs d'écran. */
export function SpecialtiesMarquee() {
  const names = SPECIALTIES.map((s) => s.name)
  const track = [...names, ...names, ...names, ...names]
  return (
    <div className={styles.marquee}>
      <p className="visually-hidden">Spécialités : {names.join(', ')}.</p>
      <div className={styles.track} aria-hidden="true">
        {track.map((name, i) => (
          <span key={i}>{name}</span>
        ))}
      </div>
    </div>
  )
}

import styles from './Stats.module.css'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'

type StatOption = {
  label: string
  value: number | string
  unit: string
}

export default function Stats() {
  const stats = useGPXViewerStore((state) => state.stats)

  const options: StatOption[] = [
    { label: 'altitud', value: stats.alt ?? '—', unit: 'm' },
    { label: 'velocidad', value: stats.speed ?? '—', unit: 'km/h' },
    { label: 'recorrido', value: stats.dist, unit: 'km' },
    { label: 'destino', value: stats.remain, unit: 'km' },
    { label: 'inclinación', value: stats.gradient ?? '—', unit: '%' },
  ]

  return (
    <div className={styles.statsGrid}>
      {options.map((s) => (
        <div key={s.label} className={styles.statCard}>
          <div className={styles.statLabel}>{s.label}</div>
          <div>
            <span className={styles.statValue}>{s.value}</span>
            <span className={styles.statUnit}>{s.unit}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

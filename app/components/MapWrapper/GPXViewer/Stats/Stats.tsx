import Stat from './Stat'
import styles from './Stats.module.css'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'

type StatOption = {
  label: string
  value: number | string
  unit?: string
  valueColor?: string
}

function getGradientColor(gradient: number | null): string {
  if (gradient === null) {
    return '#8a8680'
  }
  const abs = Math.abs(gradient)
  if (abs < 4) {
    return '#4CAF50'
  }
  if (abs < 8) {
    return '#FF9800'
  }
  return '#F44336'
}

function getGradientLabel(gradient: number | null): string {
  if (gradient === null) {
    return '—'
  }
  if (Math.abs(gradient) < 0.5) {
    return `→ ${Math.abs(gradient)}%`
  }
  return gradient > 0 ? `↗ ${gradient}%` : `↘ ${Math.abs(gradient)}%`
}

export default function Stats() {
  const stats = useGPXViewerStore((state) => state.stats)

  const options: StatOption[] = [
    { label: 'altitud', value: stats.alt ?? '—', unit: 'm' },
    { label: 'velocidad', value: stats.speed ?? '—', unit: 'km/h' },
    { label: 'recorrido', value: stats.dist, unit: 'km' },
    { label: 'destino', value: stats.remain, unit: 'km' },
    {
      label: 'inclinación',
      value: getGradientLabel(stats.gradient),
      valueColor: getGradientColor(stats.gradient),
    },
  ]

  return (
    <div className={styles.statsGrid}>
      {options.map((s) => (
        <Stat key={s.label} {...s} />
      ))}
    </div>
  )
}

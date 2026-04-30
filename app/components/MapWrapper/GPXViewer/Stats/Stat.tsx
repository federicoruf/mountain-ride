import styles from './Stats.module.css'

interface StatProps {
  label: string
  value: string | number
  unit?: string
  valueColor?: string
}

export default function Stat({ label, value, unit, valueColor }: StatProps) {
  return (
    <div className={styles.statCard}>
      <div className={styles.statLabel}>{label}</div>
      <div>
        <span className={styles.statValue} style={valueColor ? { color: valueColor } : undefined}>
          {value}
        </span>
        {unit && <span className={styles.statUnit}>{unit}</span>}
      </div>
    </div>
  )
}

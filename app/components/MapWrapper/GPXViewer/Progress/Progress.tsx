import styles from '../GPXViewer.module.css'
import { useGPXViewer } from '../GPCViewer.context'

export default function Progress() {
  const { stats } = useGPXViewer()

  return (
    <div className={styles.progressRow}>
      <span className={styles.progressLabel}>progreso</span>
      <div className={styles.progressTrack}>
        <div className={styles.progressFill} style={{ width: `${stats.progress}%` }} />
      </div>
      <span className={styles.progressPct}>{stats.progress.toFixed(0)}%</span>
    </div>
  )
}

import styles from './Progress.module.css'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'

export default function Progress() {
  const stats = useGPXViewerStore((state) => state.stats)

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

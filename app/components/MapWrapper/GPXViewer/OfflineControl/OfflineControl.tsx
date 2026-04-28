import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import styles from './OfflineControl.module.css'
import { useShallow } from 'zustand/shallow'

export default function OfflineControl() {
  const {
    fileName,
    offlineStatus,
    offlineProgress,
    offlineStoredTiles,
    downloadRouteTiles,
    clearOfflineTiles,
  } = useGPXViewerStore(
    useShallow((state) => ({
      fileName: state.fileName,
      offlineStatus: state.offlineStatus,
      offlineProgress: state.offlineProgress,
      offlineStoredTiles: state.offlineStoredTiles,
      downloadRouteTiles: state.downloadRouteTiles,
      clearOfflineTiles: state.clearOfflineTiles,
    })),
  )

  // Solo mostrar cuando hay una ruta cargada
  if (!fileName) return null

  return (
    <div className={styles.container}>
      {offlineStatus === 'idle' && (
        <button className={styles.downloadBtn} onClick={downloadRouteTiles}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          descargar zona offline
        </button>
      )}

      {offlineStatus === 'downloading' && (
        <div className={styles.progressContainer}>
          <span className={styles.progressLabel}>descargando tiles…</span>
          <div className={styles.progressTrack}>
            <div className={styles.progressFill} style={{ width: `${offlineProgress}%` }} />
          </div>
          <span className={styles.progressPct}>{offlineProgress}%</span>
        </div>
      )}

      {offlineStatus === 'done' && (
        <div className={styles.doneContainer}>
          <span className={styles.doneInfo}>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#4caf50"
              strokeWidth="2.5"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            {offlineStoredTiles} tiles guardados
          </span>
          <button className={styles.clearBtn} onClick={clearOfflineTiles}>
            borrar cache
          </button>
        </div>
      )}

      {offlineStatus === 'error' && (
        <div className={styles.doneContainer}>
          <span className={styles.errorInfo}>⚠ error al descargar</span>
          <button className={styles.downloadBtn} onClick={downloadRouteTiles}>
            reintentar
          </button>
        </div>
      )}
    </div>
  )
}

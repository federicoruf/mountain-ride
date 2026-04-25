import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import styles from './OffRouteAlert.module.css'

export default function OffRouteAlert() {
  const isOffRoute = useGPXViewerStore((state) => state.isOffRoute)

  return (
    <>
      {isOffRoute && (
        <div className={styles.alert}>
          <span style={{ fontSize: 14 }}>⚠</span>
          <span className={styles.alertText}>fuera de ruta — más de 50m del track</span>
        </div>
      )}
    </>
  )
}

import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import styles from './Controllers.module.css'
import { useShallow } from 'zustand/shallow'

export default function Controllers() {

  const { isTracking, startGPS, stopGPS, centerMap, reset } = useGPXViewerStore(
    useShallow((state) => ({
      isTracking: state.isTracking,
      startGPS: state.startGPS,
      stopGPS: state.stopGPS,
      centerMap: state.centerMap,
      reset: state.reset,
    }))
  )

  return (
    <div className={styles.controls}>
      <button className={styles.btnPrimary} onClick={isTracking ? stopGPS : startGPS}>
        {isTracking ? 'detener GPS' : 'activar GPS'}
      </button>
      <button className={styles.btnSecondary} onClick={centerMap}>
        centrar
      </button>
      <button className={styles.btnSecondary} onClick={reset}>
        resetear
      </button>
    </div>
  )
}

import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import styles from './Controllers.module.css'
import { useShallow } from 'zustand/shallow'

export default function Controllers() {
  const { isTracking, isFollowing, setFollowing, startGPS, stopGPS, centerMap, reset } =
    useGPXViewerStore(
      useShallow((state) => ({
        isTracking: state.isTracking,
        isFollowing: state.isFollowing,
        setFollowing: state.setFollowing,
        startGPS: state.startGPS,
        stopGPS: state.stopGPS,
        centerMap: state.centerMap,
        reset: state.reset,
      })),
    )

  return (
    <div className={styles.controls}>
      <button className={styles.btnPrimary} onClick={isTracking ? stopGPS : startGPS}>
        {isTracking ? 'detener GPS' : 'activar GPS'}
      </button>
      <button
        className={isFollowing ? styles.btnPrimary : styles.btnSecondary}
        onClick={() => {
          setFollowing(true)
          centerMap()
        }}
        disabled={!isTracking}
      >
        {isFollowing ? '⊕ siguiendo' : '⊕ centrar'}
      </button>
      <button className={styles.btnSecondary} onClick={reset}>
        resetear
      </button>
    </div>
  )
}

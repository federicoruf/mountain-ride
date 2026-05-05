import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import styles from './Controllers.module.css'
import { useShallow } from 'zustand/shallow'

export default function Controllers() {
  const {
    isTracking,
    isFollowing,
    isMapMaximized,
    setFollowing,
    startGPS,
    stopGPS,
    centerMap,
    reset,
    setMapMaximized,
  } = useGPXViewerStore(
    useShallow((state) => ({
      isTracking: state.isTracking,
      isFollowing: state.isFollowing,
      isMapMaximized: state.isMapMaximized,
      setFollowing: state.setFollowing,
      startGPS: state.startGPS,
      stopGPS: state.stopGPS,
      centerMap: state.centerMap,
      reset: state.reset,
      setMapMaximized: state.setMapMaximized,
    })),
  )

  return (
    <div className={styles.controls}>
      <button className={styles.btnPrimary} onClick={isTracking ? stopGPS : startGPS}>
        {isTracking ? 'detener GPS' : 'activar GPS'}
      </button>
      {/* This button centers the map on the user position when user moves the map
      On move map, center position is lost */}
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
      <button className={styles.btnSecondary} onClick={() => setMapMaximized(!isMapMaximized)}>
        {isMapMaximized ? '⊟ mapa' : '⊞ mapa'}
      </button>
    </div>
  )
}

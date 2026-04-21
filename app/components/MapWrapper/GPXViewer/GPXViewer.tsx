'use client'

import styles from './GPXViewer.module.css'
import { GPS_LABELS, GPS_COLORS } from '../../../constants'
import { GPXViewerProvider, useGPXViewer } from './GPCViewer.context'
import Dropzone from './Dropzone/Dropzone'
import Progress from './Progress/Progress'
import Stats from './Stats/Stats'
import Controllers from './Controllers/Controllers'

function GPXViewerContent() {
  const {
    mapRef,
    gpsStatus
  } = useGPXViewer()

  return (
    <div className={styles.wrapper}>
      {/* Header */}
      <div className={styles.topbar}>
        <span className={styles.wordmark}>
          GPX<span className={styles.wordmarkAccent}>/</span>GUIDE
        </span>
        <div className={styles.gpsPill}>
          <span className={styles.gpsDot} style={{ background: GPS_COLORS[gpsStatus] }} />
          {GPS_LABELS[gpsStatus]}
        </div>
      </div>

     <Dropzone />
      {/* Mapa */}
      <div ref={mapRef} className={styles.mapContainer} />

      <Progress />
      <Stats />
      <Controllers/>
    </div>
  )
}

export default function GPXViewer() {
  return (
    <GPXViewerProvider>
      <GPXViewerContent />
    </GPXViewerProvider>
  )
}
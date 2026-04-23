// GPXViewer.tsx
'use client'

import { useEffect } from 'react'
import L from 'leaflet'
import styles from './GPXViewer.module.css'
import { GPS_LABELS, GPS_COLORS } from '../../../constants'
import { GPXViewerProvider, useGPXViewer } from './GPCViewer.context'
import Dropzone from './Dropzone/Dropzone'
import Progress from './Progress/Progress'
import Stats from './Stats/Stats'
import Controllers from './Controllers/Controllers'
import ElevationProfile from './ElevationProfile/ElevationProfile'

function GPXViewerContent() {
  const { mapRef, mapInstanceRef, gpsStatus } = useGPXViewer()

  useEffect(() => {
    if (!mapRef.current) return
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove()
      mapInstanceRef.current = null
    }

    const map = L.map(mapRef.current, { zoomControl: false }).setView([40.416775, -3.70379], 6)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    mapInstanceRef.current = map

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(mapRef.current)

    return () => {
      observer.disconnect()
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])

  return (
    <div className={styles.wrapper}>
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
      <div ref={mapRef} className={styles.mapContainer}></div>
      <Progress />
      <Stats />
      <ElevationProfile />
      <Controllers />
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

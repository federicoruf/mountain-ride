// GPXViewer.tsx
'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import styles from './GPXViewer.module.css'

// Fix for default marker icons in Leaflet with Next.js
type LeafletIconDefaultPrototype = {
  _getIconUrl?: unknown
}
const iconProto = L.Icon.Default.prototype as unknown as LeafletIconDefaultPrototype
delete iconProto._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: '/leaflet/marker-icon.png',
  iconRetinaUrl: '/leaflet/marker-icon-2x.png',
  shadowUrl: '/leaflet/marker-shadow.png',
})
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import Dropzone from './Dropzone/Dropzone'
import Progress from './Progress/Progress'
import Stats from './Stats/Stats'
import Controllers from './Controllers/Controllers'
import TopNav from '../../shared/TopNav/TopNav'

export default function GPXViewer() {
  const mapRef = useRef<HTMLDivElement>(null)

  const gpsStatus = useGPXViewerStore((state) => state.gpsStatus)
  const setMapInstance = useGPXViewerStore((state) => state.setMapInstance)

  useEffect(() => {
    if (!mapRef.current) return

    const map = L.map(mapRef.current, { zoomControl: false }).setView([40.416775, -3.70379], 6)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map)

    map.on('dragstart', () => {
      useGPXViewerStore.getState().setFollowing(false)
    })

    setMapInstance(map)

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(mapRef.current)

    return () => {
      observer.disconnect()
      map.remove()
      setMapInstance(null)
    }
  }, [setMapInstance])

  return (
    <div className={styles.wrapper}>
      <div className={styles.topbar}>
        <TopNav gpsStatus={gpsStatus} />
      </div>

      <Dropzone />
      <div ref={mapRef} className={styles.mapContainer}></div>
      <Progress />
      <Stats />
      <Controllers />
    </div>
  )
}

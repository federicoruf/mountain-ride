// GPXViewer.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { tileLayerOffline } from 'leaflet.offline'
import 'leaflet/dist/leaflet.css'
import styles from './GPXViewer.module.css'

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
import ElevationChart from '@/app/components/shared/ElevationChart/ElevationChart'
import { useShallow } from 'zustand/shallow'
import OffRouteAlert from './OffRouteAlert/OffRouteAlert'
import OfflineControl from './OfflineControl/OfflineControl'
import { useSharedRouteStore } from '@/app/store/useSharedRoute.store'
import GpsDebugOverlay from '@/app/components/shared/GpsDebugOverlay/GpsDebugOverlay'
import { startGPXSimulation } from '@/app/utils/gpsSimulator'

export default function GPXViewer() {
  console.log('[ENV]', {
    NODE_ENV: process.env.NODE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,
  })

  const mapRef = useRef<HTMLDivElement>(null)
  const [isLocating, setIsLocating] = useState(() => Boolean(navigator?.geolocation))
  const { pendingRoute, clearPendingRoute } = useSharedRouteStore(
    useShallow((state) => ({
      pendingRoute: state.pendingRoute,
      clearPendingRoute: state.clearPendingRoute,
    })),
  )

  const {
    gpsStatus,
    routePoints,
    totalDist,
    isMapMaximized,
    mapInstance,
    setMapInstance,
    setHoverMarker,
    setOfflineTileLayer,
    refreshStorageInfo,
    loadRoute,
    setMapMaximized,
    startGPS,
  } = useGPXViewerStore(
    useShallow((state) => ({
      gpsStatus: state.gpsStatus,
      routePoints: state.routePoints,
      totalDist: state.totalDist,
      isMapMaximized: state.isMapMaximized,
      mapInstance: state.mapInstance,
      setMapInstance: state.setMapInstance,
      setHoverMarker: state.setHoverMarker,
      setOfflineTileLayer: state.setOfflineTileLayer,
      refreshStorageInfo: state.refreshStorageInfo,
      loadRoute: state.loadRoute,
      setMapMaximized: state.setMapMaximized,
      startGPS: state.startGPS,
    })),
  )

  const [simulating, setSimulating] = useState(false)
  const stopSimRef = useRef<(() => void) | null>(null)

  const toggleSimulation = () => {
    if (simulating) {
      stopSimRef.current?.()
      setSimulating(false)
    } else {
      stopSimRef.current = startGPXSimulation(routePoints)
      startGPS()
      setSimulating(true)
    }
  }
  useEffect(() => {
    if (!pendingRoute || pendingRoute.length < 2 || !mapInstance) {
      return
    }

    const apply = () => {
      loadRoute(pendingRoute)
      clearPendingRoute()
    }

    if (routePoints.length > 0) {
      const confirmed = window.confirm('¿Quieres reemplazar la ruta actual con la ruta creada?')
      if (confirmed) {
        apply()
      } else {
        clearPendingRoute()
      }
    } else {
      apply()
    }
  }, [pendingRoute, mapInstance])

  useEffect(() => {
    if (!mapRef.current) {
      return
    }

    let isAlive = true
    let userLocationMarker: L.Marker | null = null
    const userLocationIcon = L.divIcon({
      className: '',
      html: `<div style="width:14px;height:14px;background:#1E88E5;border:2px solid #e8e4dc;border-radius:50%"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    })

    const map = L.map(mapRef.current, { zoomControl: false }).setView([40.416775, -3.70379], 16)
    const offlineLayer = tileLayerOffline('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    })
    offlineLayer.addTo(map)
    setOfflineTileLayer(offlineLayer)
    refreshStorageInfo()
    L.control.zoom({ position: 'bottomright' }).addTo(map)

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!isAlive) {
            return
          }

          const container = map.getContainer()
          if (!container?.isConnected) {
            return
          }

          const { latitude: lat, longitude: lng } = pos.coords
          map.setView([lat, lng], 15, { animate: true })

          if (!userLocationMarker) {
            userLocationMarker = L.marker([lat, lng], { icon: userLocationIcon }).addTo(map)
          } else {
            userLocationMarker.setLatLng([lat, lng])
          }

          setIsLocating(false)
        },
        () => {
          console.info('GPS no disponible, usando posición por defecto')
          setIsLocating(false)
        },
        { enableHighAccuracy: true, timeout: 10000 },
      )
    }

    map.on('dragstart', () => {
      useGPXViewerStore.getState().setFollowing(false)
    })

    setMapInstance(map)

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(mapRef.current)

    return () => {
      isAlive = false
      observer.disconnect()
      if (userLocationMarker) userLocationMarker.remove()
      map.remove()
      setMapInstance(null)
      setOfflineTileLayer(null)
    }
  }, [setMapInstance, setOfflineTileLayer, refreshStorageInfo])

  useEffect(() => {
    if (!mapInstance) {
      return
    }

    // Esperar múltiples frames para que el CSS se aplique completamente
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        ;(mapInstance as L.Map).invalidateSize({ pan: false })
      })
    })
  }, [isMapMaximized, mapInstance])

  return (
    <div className={styles.wrapper}>
      <div className={styles.topbar}>
        <TopNav gpsStatus={gpsStatus} />
      </div>

      <Dropzone />
      <OfflineControl />
      <div className={styles.mapShell}>
        {isLocating && <div className={styles.loadingOverlay}>Localizando…</div>}
        <div className={isMapMaximized ? styles.mapContainerMaximized : styles.mapContainer}>
          <div ref={mapRef} style={{ width: '100%', height: '100%' }}></div>
        </div>
      </div>
      {isMapMaximized && (
        <button className={styles.closeMaximized} onClick={() => setMapMaximized(false)}>
          ✕ minimizar
        </button>
      )}
      <ElevationChart
        routePoints={routePoints}
        totalDist={totalDist}
        onHoverPoint={setHoverMarker}
      />
      <OffRouteAlert />
      <Progress />
      <Stats />
      <Controllers />
      <GpsDebugOverlay />
      {process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production' && routePoints.length > 0 && (
        <button
          onClick={toggleSimulation}
          style={{
            position: 'fixed',
            top: 60,
            right: 8,
            zIndex: 9999,
            background: simulating ? '#ff4444' : '#00cc66',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '6px 12px',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          {simulating ? '⏹ Stop sim' : '▶ Simular GPX'}
        </button>
      )}
    </div>
  )
}

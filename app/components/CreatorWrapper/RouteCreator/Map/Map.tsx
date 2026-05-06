'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import styles from './Map.module.css'
import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useShallow } from 'zustand/shallow'
import * as Sentry from '@sentry/nextjs'

export default function Map() {
  const mapRef = useRef<HTMLDivElement>(null)

  const {
    points,
    addPoint,
    setPendingPoint,
    setMapInstance,
    isEditingStart,
    setEditingStart,
    replaceStart,
  } = useRouteCreatorStore(
    useShallow((state) => ({
      points: state.points,
      addPoint: state.addPoint,
      setPendingPoint: state.setPendingPoint,
      setMapInstance: state.setMapInstance,
      isEditingStart: state.isEditingStart,
      setEditingStart: state.setEditingStart,
      replaceStart: state.replaceStart,
    })),
  )
  const pointsRef = useRef(points)
  const isEditingStartRef = useRef(isEditingStart)

  useEffect(() => {
    isEditingStartRef.current = isEditingStart
  }, [isEditingStart])

  useEffect(() => {
    pointsRef.current = points
  }, [points])

  useEffect(() => {
    if (!mapRef.current) return

    const map = L.map(mapRef.current, { zoomControl: false }).setView([40.416775, -3.70379], 6)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map)

    // Save the Leaflet instance in Zustand
    setMapInstance(map)

    map.on('click', (e: L.LeafletMouseEvent) => {
      const newPoint = { lat: e.latlng.lat, lng: e.latlng.lng, ele: 0 }

      if (isEditingStartRef.current) {
        replaceStart(newPoint)
        setEditingStart(false)
        return
      }

      if (pointsRef.current.length < 2) {
        addPoint(newPoint, 'destination')
      } else {
        setPendingPoint(newPoint)
      }
    })

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(mapRef.current)

    if (navigator.geolocation) {
      let isMounted = true

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!isMounted) {
            return
          }

          const { latitude: lat, longitude: lng, altitude, accuracy } = pos.coords

          // 📊 Log: GPS location acquired
          Sentry.captureMessage('GPS location acquired', {
            level: 'info',
            contexts: {
              gps: {
                latitude: lat,
                longitude: lng,
                accuracy: accuracy,
                altitude: altitude,
                timestamp: new Date().toISOString(),
              },
            },
            tags: {
              component: 'Map',
              feature: 'gps_location',
            },
          })

          map.setView([lat, lng], 15, { animate: true })
          if (pointsRef.current.length === 0) {
            addPoint({ lat, lng, ele: 0 }, 'destination')
          }
        },
        () => console.info('GPS no disponible, usando posición por defecto'),
        { enableHighAccuracy: true, timeout: 10000 },
      )

      // cleanup
      return () => {
        isMounted = false
        observer.disconnect()
        map.remove()
        setMapInstance(null)
      }
    }
  }, [setMapInstance])

  return <div ref={mapRef} className={styles.map}></div>
}

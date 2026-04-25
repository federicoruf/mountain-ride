'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import styles from './Map.module.css'
import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useShallow } from 'zustand/shallow'

export default function Map() {
  const mapRef = useRef<HTMLDivElement>(null)

  const { points, addPoint, setPendingPoint, setMapInstance } = useRouteCreatorStore(
    useShallow((state) => ({
      points: state.points,
      addPoint: state.addPoint,
      setPendingPoint: state.setPendingPoint,
      setMapInstance: state.setMapInstance,
    })),
  )
  const pointsRef = useRef(points)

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

    // Guardamos la instancia de Leaflet en Zustand
    setMapInstance(map)

    map.on('click', (e: L.LeafletMouseEvent) => {
      const newPoint = { lat: e.latlng.lat, lng: e.latlng.lng, ele: 0 }
      if (pointsRef.current.length < 2) {
        addPoint(newPoint, 'destination')
      } else {
        setPendingPoint(newPoint)
      }
    })

    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(mapRef.current)

    return () => {
      observer.disconnect()
      map.remove()
      setMapInstance(null)
    }
  }, [setMapInstance])

  return <div ref={mapRef} className={styles.map}></div>
}

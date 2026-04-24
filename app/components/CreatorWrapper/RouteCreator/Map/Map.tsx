'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useRouteCreator } from '../RouteCreator.context'
import styles from './Map.module.css'

export default function Map() {
  const { mapRef, mapInstanceRef, points, addPoint, setPendingPoint } = useRouteCreator()
  const pointsRef = useRef(points)

  useEffect(() => {
    pointsRef.current = points
  }, [points])

  useEffect(() => {
    if (!mapRef.current) return
    if (mapInstanceRef.current) {
      ; (mapInstanceRef.current as L.Map).remove()
        ; (mapInstanceRef as React.MutableRefObject<unknown>).current = null
    }

    const map = L.map(mapRef.current, { zoomControl: false }).setView([40.416775, -3.70379], 6)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map)
      ; (mapInstanceRef as React.MutableRefObject<unknown>).current = map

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
        ; (mapInstanceRef as React.MutableRefObject<unknown>).current = null
    }
  }, [])

  return <div ref={mapRef} className={styles.map}></div>
}
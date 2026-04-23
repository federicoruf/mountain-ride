'use client'

import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { GpsStatus, RoutePoint, Stats } from '../../../types'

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

export type GPXViewerContextValue = {
  mapRef: React.RefObject<HTMLDivElement | null>
  mapInstanceRef: React.RefObject<L.Map | null>
  routePoints: RoutePoint[]
  elevationData: { distance: number; elevation: number }[]
  totalDist: number
  stats: Stats
  isTracking: boolean
  isOffRoute: boolean
  gpsStatus: GpsStatus
  fileName: string | null

  handleFile: (file: File) => void
  startGPS: () => void
  stopGPS: () => void
  centerMap: () => void
  reset: () => void
}

const GPXViewerContext = createContext<GPXViewerContextValue | null>(null)

export function useGPXViewer(): GPXViewerContextValue {
  const ctx = useContext(GPXViewerContext)
  if (!ctx) throw new Error('useGPXViewer must be used within GPXViewerProvider')
  return ctx
}

export function GPXViewerProvider({ children }: PropsWithChildren) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const routeLayerRef = useRef<L.Polyline | null>(null)
  const userMarkerRef = useRef<L.Marker | null>(null)
  const watchIdRef = useRef<number | null>(null)

  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([])
  const [elevationData, setElevationData] = useState<{ distance: number; elevation: number }[]>([])
  const [totalDist, setTotalDist] = useState(0)
  const [stats, setStats] = useState<Stats>({
    alt: null,
    speed: null,
    dist: 0,
    remain: 0,
    progress: 0,
  })
  const [isTracking, setIsTracking] = useState(false)
  const [isOffRoute, setIsOffRoute] = useState(false)
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('inactive')
  const [fileName, setFileName] = useState<string | null>(null)

  const haversine = useCallback((a: RoutePoint, b: RoutePoint): number => {
    const R = 6371
    const dLat = ((b.lat - a.lat) * Math.PI) / 180
    const dLng = ((b.lng - a.lng) * Math.PI) / 180
    const x =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((a.lat * Math.PI) / 180) *
        Math.cos((b.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
  }, [])

  const calcTotalDist = useCallback(
    (pts: RoutePoint[]) =>
      pts.reduce((acc, pt, i) => (i === 0 ? 0 : acc + haversine(pts[i - 1], pt)), 0),
    [haversine],
  )

  const distToSegment = useCallback(
    (p: RoutePoint, a: RoutePoint, b: RoutePoint): number => {
      const dx = b.lat - a.lat
      const dy = b.lng - a.lng
      if (dx === 0 && dy === 0) return haversine(p, a) * 1000
      let t = ((p.lat - a.lat) * dx + (p.lng - a.lng) * dy) / (dx * dx + dy * dy)
      t = Math.max(0, Math.min(1, t))
      return haversine(p, { lat: a.lat + t * dx, lng: a.lng + t * dy, ele: 0 }) * 1000
    },
    [haversine],
  )

  const nearestSegment = useCallback(
    (pos: RoutePoint, pts: RoutePoint[]) => {
      let minD = Infinity
      let idx = 0
      for (let i = 0; i < pts.length - 1; i++) {
        const d = distToSegment(pos, pts[i], pts[i + 1])
        if (d < minD) {
          minD = d
          idx = i
        }
      }
      return { idx, dist: minD }
    },
    [distToSegment],
  )

  const stopGPS = useCallback(() => {
    if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current)
    watchIdRef.current = null
    setIsTracking(false)
    setGpsStatus('inactive')
  }, [])

  const reset = useCallback(() => {
    stopGPS()
    const map = mapInstanceRef.current
    if (map) {
      if (routeLayerRef.current) {
        map.removeLayer(routeLayerRef.current)
        routeLayerRef.current = null
      }
      if (userMarkerRef.current) {
        map.removeLayer(userMarkerRef.current)
        userMarkerRef.current = null
      }
      map.setView([40.416775, -3.70379], 6)
    }
    setRoutePoints([])
    setElevationData([])
    setTotalDist(0)
    setFileName(null)
    setStats({ alt: null, speed: null, dist: 0, remain: 0, progress: 0 })
    setIsOffRoute(false)
    const input = document.getElementById('gpx-input') as HTMLInputElement | null
    if (input) input.value = ''
  }, [stopGPS])

  const handleFile = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const parser = new DOMParser()
        const xml = parser.parseFromString(ev.target?.result as string, 'text/xml')
        const trkpts = xml.querySelectorAll('trkpt')
        if (!trkpts.length) {
          alert('No se encontraron puntos de track en el archivo GPX.')
          return
        }

        const pts: RoutePoint[] = Array.from(trkpts).map((pt) => ({
          lat: parseFloat(pt.getAttribute('lat')!),
          lng: parseFloat(pt.getAttribute('lon')!),
          ele: parseFloat(pt.querySelector('ele')?.textContent || '0'),
        }))

        let cumulativeDist = 0
        const elData = pts.map((pt, i) => {
          // define haversineKm function
          if (i > 0) cumulativeDist += haversine(pts[i - 1], pt)
          return {
            distance: parseFloat(cumulativeDist.toFixed(2)),
            elevation: pt.ele,
          }
        })

        const map = mapInstanceRef.current
        if (!map) return

        if (routeLayerRef.current) map.removeLayer(routeLayerRef.current)
        routeLayerRef.current = L.polyline(
          pts.map((p) => [p.lat, p.lng]),
          {
            color: '#D84315',
            weight: 3,
            opacity: 1,
          },
        ).addTo(map)
        map.fitBounds(routeLayerRef.current.getBounds(), { padding: [40, 40] })

        const dist = calcTotalDist(pts)
        setRoutePoints(pts)
        setElevationData(elData)
        setTotalDist(dist)
        setFileName(file.name)
        setStats((s) => ({
          ...s,
          remain: parseFloat(dist.toFixed(1)),
          dist: 0,
          progress: 0,
        }))
      }
      reader.readAsText(file)
    },
    [calcTotalDist],
  )

  const startGPS = useCallback(() => {
    if (!navigator.geolocation) {
      alert('Geolocalización no disponible.')
      return
    }
    setGpsStatus('searching')
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, altitude, speed } = pos.coords
        setGpsStatus('active')
        setStats((s) => ({
          ...s,
          alt: altitude ? Math.round(altitude) : null,
          speed: speed ? parseFloat((speed * 3.6).toFixed(1)) : null,
        }))

        const map = mapInstanceRef.current
        if (!map) return

        const userPos: RoutePoint = { lat, lng, ele: 0 }
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:14px;height:14px;background:#D84315;border:2px solid #e8e4dc;border-radius:50%"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        })

        if (!userMarkerRef.current)
          userMarkerRef.current = L.marker([lat, lng], { icon }).addTo(map)
        else userMarkerRef.current.setLatLng([lat, lng])

        if (routePoints.length > 1) {
          const { idx, dist } = nearestSegment(userPos, routePoints)
          const traveled = calcTotalDist(routePoints.slice(0, idx + 1))
          const progress = Math.min(100, (traveled / totalDist) * 100)
          setStats((s) => ({
            ...s,
            dist: parseFloat(traveled.toFixed(1)),
            remain: parseFloat(Math.max(0, totalDist - traveled).toFixed(1)),
            progress: parseFloat(progress.toFixed(1)),
          }))
          setIsOffRoute(dist > 50)
        }
      },
      (err) => {
        setGpsStatus('error')
        console.error(err)
      },
      { enableHighAccuracy: true, maximumAge: 2000 },
    )
    watchIdRef.current = id
    setIsTracking(true)
  }, [calcTotalDist, nearestSegment, routePoints, totalDist])

  const centerMap = useCallback(() => {
    const map = mapInstanceRef.current
    if (!map) return
    if (userMarkerRef.current) map.setView(userMarkerRef.current.getLatLng(), 15, { animate: true })
    else if (routeLayerRef.current)
      map.fitBounds(routeLayerRef.current.getBounds(), { padding: [40, 40] })
  }, [])

  const value = useMemo<GPXViewerContextValue>(
    () => ({
      mapRef,
      mapInstanceRef,
      routePoints,
      elevationData,
      totalDist,
      stats,
      isTracking,
      isOffRoute,
      gpsStatus,
      fileName,
      handleFile,
      startGPS,
      stopGPS,
      centerMap,
      reset,
    }),
    [
      routePoints,
      elevationData,
      totalDist,
      stats,
      isTracking,
      isOffRoute,
      gpsStatus,
      fileName,
      handleFile,
      startGPS,
      stopGPS,
      centerMap,
      reset,
    ],
  )

  return <GPXViewerContext.Provider value={value}>{children}</GPXViewerContext.Provider>
}

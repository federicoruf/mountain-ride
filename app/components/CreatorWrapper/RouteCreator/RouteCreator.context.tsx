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
import { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import { totalDistanceKm } from '@/core/domain/route/geo'
import { buildRoute, WaypointMode } from '@/core/application/usecases/buildRoute'
import { downloadGPX } from '@/core/domain/route/gpxExporter'

export type RouteCreatorContextValue = {
  mapRef: React.RefObject<HTMLDivElement | null>
  mapInstanceRef: React.RefObject<L.Map | null>
  points: RoutePoint[]
  totalDistKm: number
  pendingPoint: RoutePoint | null
  addPoint: (point: RoutePoint, mode: WaypointMode) => void
  confirmPendingPoint: (mode: WaypointMode) => void
  cancelPendingPoint: () => void
  removePoint: (index: number) => void
  undo: () => void
  clear: () => void
  exportGPX: () => void
  setPendingPoint: (points: RoutePoint) => void
}

const RouteCreatorContext = createContext<RouteCreatorContextValue | null>(null)

export function useRouteCreator(): RouteCreatorContextValue {
  const ctx = useContext(RouteCreatorContext)
  if (!ctx) throw new Error('useRouteCreator must be used within RouteCreatorProvider')
  return ctx
}

export function RouteCreatorProvider({ children }: PropsWithChildren) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const routeLayerRef = useRef<L.Polyline | null>(null)
  const markersRef = useRef<L.CircleMarker[]>([])

  const [points, setPoints] = useState<RoutePoint[]>([])
  const [totalDistKm, setTotalDistKm] = useState(0)
  const [pendingPoint, setPendingPoint] = useState<RoutePoint | null>(null)
  const [history, setHistory] = useState<RoutePoint[][]>([])

  const redrawRoute = useCallback((pts: RoutePoint[]) => {
    const map = mapInstanceRef.current
    if (!map) return

    // Limpiar markers anteriores
    markersRef.current.forEach((m) => map.removeLayer(m))
    markersRef.current = []

    // Limpiar línea anterior
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current)
      routeLayerRef.current = null
    }

    if (pts.length === 0) return

    // Dibujar línea
    if (pts.length > 1) {
      routeLayerRef.current = L.polyline(
        pts.map((p) => [p.lat, p.lng]),
        { color: '#D84315', weight: 3, opacity: 1, dashArray: '6,4' },
      ).addTo(map)
    }

    // Dibujar markers
    pts.forEach((p, i) => {
      const isFirst = i === 0
      const isLast = i === pts.length - 1
      const color = isFirst || isLast ? '#2a881eff' : '#D84315'
      const marker = L.circleMarker([p.lat, p.lng], {
        radius: isFirst || isLast ? 7 : 5,
        fillColor: color,
        color: color,
        weight: 2,
        fillOpacity: 1,
      }).addTo(map)
      markersRef.current.push(marker)
    })
  }, [])

  const addPoint = useCallback(
    (point: RoutePoint, mode: WaypointMode) => {
      setPoints((prev) => {
        setHistory((h) => [...h, prev])
        const { points: newPoints, totalDistKm: newDist } = buildRoute(prev, point, mode)
        setTotalDistKm(newDist)
        redrawRoute(newPoints)
        return newPoints
      })
      setPendingPoint(null)
    },
    [redrawRoute],
  )

  const confirmPendingPoint = useCallback(
    (mode: WaypointMode) => {
      if (!pendingPoint) return
      addPoint(pendingPoint, mode)
    },
    [pendingPoint, addPoint],
  )

  const cancelPendingPoint = useCallback(() => {
    setPendingPoint(null)
  }, [])

  const removePoint = useCallback(
    (index: number) => {
      setPoints((prev) => {
        setHistory((h) => [...h, prev])
        const newPoints = prev.filter((_, i) => i !== index)
        setTotalDistKm(totalDistanceKm(newPoints))
        redrawRoute(newPoints)
        return newPoints
      })
    },
    [redrawRoute],
  )

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h
      const prev = h[h.length - 1]
      setPoints(prev)
      setTotalDistKm(totalDistanceKm(prev))
      redrawRoute(prev)
      return h.slice(0, -1)
    })
  }, [redrawRoute])

  const clear = useCallback(() => {
    setHistory((h) => [...h, points])
    setPoints([])
    setTotalDistKm(0)
    redrawRoute([])
  }, [points, redrawRoute])

  const exportGPX = useCallback(() => {
    if (points.length < 2) {
      alert('Añade al menos 2 puntos para exportar la ruta.')
      return
    }
    downloadGPX(points, 'mi-ruta')
  }, [points])

  const value = useMemo<RouteCreatorContextValue>(
    () => ({
      mapRef,
      mapInstanceRef,
      points,
      totalDistKm,
      pendingPoint,
      addPoint,
      confirmPendingPoint,
      cancelPendingPoint,
      removePoint,
      undo,
      clear,
      exportGPX,
      setPendingPoint,
    }),
    [
      points,
      totalDistKm,
      pendingPoint,
      addPoint,
      confirmPendingPoint,
      cancelPendingPoint,
      removePoint,
      undo,
      clear,
      exportGPX,
      setPendingPoint,
    ],
  )

  return <RouteCreatorContext.Provider value={value}>{children}</RouteCreatorContext.Provider>
}

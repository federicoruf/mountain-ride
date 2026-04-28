import { create } from 'zustand'
import L from 'leaflet'
import { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import { totalDistanceKm } from '@/core/domain/route/geo'
import { buildRoute, WaypointMode } from '@/core/application/usecases/buildRoute'
import { downloadGPX } from '@/core/domain/route/gpxExporter'
import { fetchRouteFromORS } from '@/core/infrastructure/routing/orsRouter'

// Variables fuera de React para el mapa
// Esto evita el uso de useRef y previene renders innecesarios.
let routeLayer: L.Polyline | null = null
let markers: L.CircleMarker[] = []
let hoverMarker: L.CircleMarker | null = null

const redrawRouteOnMap = (pts: RoutePoint[], map: L.Map | null) => {
  if (!map) return

  markers.forEach((m) => map.removeLayer(m))
  markers = []

  if (routeLayer) {
    map.removeLayer(routeLayer)
    routeLayer = null
  }

  if (pts.length === 0) return

  if (pts.length > 1) {
    routeLayer = L.polyline(
      pts.map((p) => [p.lat, p.lng]),
      { color: '#D84315', weight: 3, opacity: 1, dashArray: '6,4' },
    ).addTo(map)
  }

  const endpoints =
    pts.length === 1
      ? [{ p: pts[0], isEndpoint: true }]
      : [
          { p: pts[0], isEndpoint: true },
          { p: pts[pts.length - 1], isEndpoint: true },
        ]

  endpoints.forEach(({ p }) => {
    const marker = L.circleMarker([p.lat, p.lng], {
      radius: 7,
      fillColor: '#2a881e',
      color: '#e8e4dc',
      weight: 2,
      fillOpacity: 1,
    }).addTo(map)
    markers.push(marker)
  })
}

interface RouteCreatorState {
  // State
  points: RoutePoint[]
  totalDistKm: number
  pendingPoint: RoutePoint | null
  history: RoutePoint[][]
  mapInstance: L.Map | null
  isLoadingRoute: boolean
  routedPoints: RoutePoint[]

  // Actions
  setMapInstance: (map: L.Map | null) => void
  addPoint: (point: RoutePoint, mode: WaypointMode) => Promise<void>
  confirmPendingPoint: (mode: WaypointMode) => void
  cancelPendingPoint: () => void
  removePoint: (index: number) => void
  undo: () => void
  clear: () => void
  exportGPX: () => void
  setPendingPoint: (point: RoutePoint | null) => void
  setHoverMarker: (point: RoutePoint | null) => void
}

export const useRouteCreatorStore = create<RouteCreatorState>((set, get) => ({
  // --- INITIAL STATE ---
  points: [],
  totalDistKm: 0,
  pendingPoint: null,
  history: [],
  routedPoints: [],
  mapInstance: null,
  isLoadingRoute: false,

  // --- ACTIONS ---
  setMapInstance: (map) => {
    set({ mapInstance: map })
  },

  addPoint: async (point, mode) => {
    const { points: currentPoints, history: currentHistory, mapInstance } = get()

    const { points: newPoints, totalDistKm: newDist } = buildRoute(currentPoints, point, mode)

    set({
      history: [...currentHistory, currentPoints],
      pendingPoint: null,
      isLoadingRoute: true,
    })

    try {
      // Si hay 2+ puntos llamamos a ORS para obtener la ruta real
      const routedPoints = newPoints.length >= 2 ? await fetchRouteFromORS(newPoints) : newPoints

      redrawRouteOnMap(routedPoints, mapInstance)

      set({
        points: newPoints, // guardamos los puntos originales del usuario
        routedPoints: routedPoints,
        totalDistKm: newDist,
        isLoadingRoute: false,
      })
    } catch (err) {
      console.error('Error obteniendo ruta:', err)
      // Si ORS falla dibujamos línea recta como fallback
      redrawRouteOnMap(newPoints, mapInstance)
      set({
        points: newPoints,
        totalDistKm: newDist,
        isLoadingRoute: false,
      })
    }
  },

  confirmPendingPoint: (mode) => {
    const { pendingPoint, addPoint } = get()
    if (!pendingPoint) return
    addPoint(pendingPoint, mode)
  },

  cancelPendingPoint: () => {
    set({ pendingPoint: null })
  },

  removePoint: (index) => {
    const { points: currentPoints, history: currentHistory, mapInstance } = get()

    const newPoints = currentPoints.filter((_, i) => i !== index)
    redrawRouteOnMap(newPoints, mapInstance)

    set({
      points: newPoints,
      totalDistKm: totalDistanceKm(newPoints),
      history: [...currentHistory, currentPoints],
    })
  },

  undo: () => {
    const { history: currentHistory, mapInstance } = get()

    if (currentHistory.length === 0) return

    // Obtenemos el último estado del historial
    const prevPoints = currentHistory[currentHistory.length - 1]

    redrawRouteOnMap(prevPoints, mapInstance)

    set({
      points: prevPoints,
      totalDistKm: totalDistanceKm(prevPoints),
      history: currentHistory.slice(0, -1), // Quitamos el último elemento del historial
    })
  },

  clear: () => {
    const { points: currentPoints, history: currentHistory, mapInstance } = get()

    redrawRouteOnMap([], mapInstance)

    set({
      points: [],
      totalDistKm: 0,
      history: [...currentHistory, currentPoints], // Guardamos el estado actual por si quiere "deshacer el borrar todo"
    })
  },

  exportGPX: () => {
    const { routedPoints } = get()
    if (routedPoints.length < 2) {
      alert('Añade al menos 2 puntos para exportar la ruta.')
      return
    }
    downloadGPX(routedPoints, 'mi-ruta')
  },

  setPendingPoint: (point) => {
    set({ pendingPoint: point })
  },

  setHoverMarker: (point) => {
    const { mapInstance } = get()
    if (!mapInstance) return
    if (!point) {
      if (hoverMarker) {
        hoverMarker.remove()
        hoverMarker = null
      }
      return
    }
    if (!hoverMarker) {
      hoverMarker = L.circleMarker([point.lat, point.lng], {
        radius: 6,
        fillColor: '#e8e4dc',
        color: '#D84315',
        weight: 2,
        fillOpacity: 1,
      }).addTo(mapInstance)
    } else {
      hoverMarker.setLatLng([point.lat, point.lng])
    }
  },
}))

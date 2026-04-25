import { create } from 'zustand'
import L from 'leaflet'
import { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import { totalDistanceKm } from '@/core/domain/route/geo'
import { buildRoute, WaypointMode } from '@/core/application/usecases/buildRoute'
import { downloadGPX } from '@/core/domain/route/gpxExporter'

// Variables fuera de React para el mapa
// Esto evita el uso de useRef y previene renders innecesarios.
let routeLayer: L.Polyline | null = null
let markers: L.CircleMarker[] = []

// Función auxiliar (privada al archivo) para redibujar en el mapa
const redrawRouteOnMap = (pts: RoutePoint[], map: L.Map | null) => {
  if (!map) return

  // Limpiar markers anteriores
  markers.forEach((m) => map.removeLayer(m))
  markers = []

  // Limpiar línea anterior
  if (routeLayer) {
    map.removeLayer(routeLayer)
    routeLayer = null
  }

  if (pts.length === 0) return

  // Dibujar línea
  if (pts.length > 1) {
    routeLayer = L.polyline(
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
    markers.push(marker)
  })
}

// Interfaz de nuestro estado y acciones
interface RouteCreatorState {
  // Estado
  points: RoutePoint[]
  totalDistKm: number
  pendingPoint: RoutePoint | null
  history: RoutePoint[][]
  mapInstance: L.Map | null

  // Acciones
  setMapInstance: (map: L.Map | null) => void
  addPoint: (point: RoutePoint, mode: WaypointMode) => void
  confirmPendingPoint: (mode: WaypointMode) => void
  cancelPendingPoint: () => void
  removePoint: (index: number) => void
  undo: () => void
  clear: () => void
  exportGPX: () => void
  setPendingPoint: (point: RoutePoint | null) => void
}

export const useRouteCreatorStore = create<RouteCreatorState>((set, get) => ({
  // --- ESTADO INICIAL ---
  points: [],
  totalDistKm: 0,
  pendingPoint: null,
  history: [],
  mapInstance: null,

  // --- ACCIONES ---
  setMapInstance: (map) => {
    set({ mapInstance: map })
  },

  addPoint: (point, mode) => {
    // get() lee el estado actual antes de modificarlo
    const { points: currentPoints, history: currentHistory, mapInstance } = get()
    
    // Calculamos los nuevos puntos usando tu caso de uso
    const { points: newPoints, totalDistKm: newDist } = buildRoute(currentPoints, point, mode)

    // Redibujamos la ruta en el mapa directamente
    redrawRouteOnMap(newPoints, mapInstance)

    // Guardamos el nuevo estado (incluyendo el historial para la función deshacer)
    set({
      points: newPoints,
      totalDistKm: newDist,
      history: [...currentHistory, currentPoints],
      pendingPoint: null,
    })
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
    const { points } = get()
    if (points.length < 2) {
      alert('Añade al menos 2 puntos para exportar la ruta.')
      return
    }
    downloadGPX(points, 'mi-ruta')
  },

  setPendingPoint: (point) => {
    set({ pendingPoint: point })
  },
}))

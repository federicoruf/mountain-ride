import { create } from 'zustand'
import L from 'leaflet'
import { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import { Stats } from '@/core/domain/route/Stats.vo'
import { GpsStatus } from '@/core/domain/route/GpsStatus.vo'
import { totalDistanceKm, calcGradientPct, haversineKm } from '@/core/domain/route/geo'
import { updateRouteTracking } from '@/core/application/usecases/updateRouteTracking'
import { parseGPX } from '@/core/domain/route/gpxParser'
import {
  type TileLayerOffline,
  downloadTile,
  saveTile,
  getStorageLength,
  truncate,
} from 'leaflet.offline'
import * as Sentry from '@sentry/nextjs'
import { getElevation } from '@/core/infrastructure/elevation/openMeteo'
import { MIN_DISTANCE_KILOMETERS_UPDATE } from '../constants'

// Because these variables are here, modifying them do not affect re-renders
let routeLayer: L.Polyline | null = null
let userMarker: L.Marker | null = null
let watchId: number | null = null
let hoverMarker: L.CircleMarker | null = null
let prevUserPos: RoutePoint | null = null
let stillTimer: ReturnType<typeof setTimeout> | null = null
let lastFetchedLocation: RoutePoint | null = null
let manualLockTimer: ReturnType<typeof setTimeout> | null = null

type OfflineStatus = 'idle' | 'downloading' | 'done' | 'error'

interface GPXViewerState {
  // State
  routePoints: RoutePoint[]
  totalDist: number
  stats: Stats
  isTracking: boolean
  isOffRoute: boolean
  gpsStatus: GpsStatus
  fileName: string | null
  mapInstance: L.Map | null
  isFollowing: boolean
  isMapMaximized: boolean
  currentPos: RoutePoint | null

  // Offline state
  offlineTileLayer: TileLayerOffline | null
  offlineStatus: OfflineStatus
  offlineProgress: number
  offlineStoredTiles: number

  setMapInstance: (map: L.Map | null) => void
  handleFile: (file: File) => void
  startGPS: () => void
  stopGPS: () => void
  centerMap: () => void
  reset: () => void
  setFollowing: (value: boolean) => void
  setHoverMarker: (point: RoutePoint | null) => void
  loadRoute: (pts: RoutePoint[]) => void
  setMapMaximized: (value: boolean) => void

  // Offline actions
  setOfflineTileLayer: (layer: TileLayerOffline | null) => void
  downloadRouteTiles: () => Promise<void>
  clearOfflineTiles: () => Promise<void>
  refreshStorageInfo: () => Promise<void>
}

// Zustand Store
export const useGPXViewerStore = create<GPXViewerState>((set, get) => ({
  // --- Initial State ---
  routePoints: [],
  totalDist: 0,
  stats: { alt: null, speed: null, dist: 0, remain: 0, progress: 0, gradient: null },
  isTracking: false,
  isOffRoute: false,
  gpsStatus: 'inactive',
  fileName: null,
  mapInstance: null,
  isMapMaximized: false,
  currentPos: null,

  // Offline initial state
  offlineTileLayer: null,
  offlineStatus: 'idle',
  offlineProgress: 0,
  offlineStoredTiles: 0,
  isFollowing: false,

  // --- ACTIONS ---

  setMapInstance: (map) => {
    set({ mapInstance: map })
  },

  stopGPS: () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId)
    }
    if (stillTimer) {
      clearTimeout(stillTimer)
      stillTimer = null
    }
    watchId = null
    prevUserPos = null
    set({ isTracking: false, gpsStatus: 'inactive', isFollowing: false, isMapMaximized: false })
  },

  reset: () => {
    const { stopGPS, mapInstance } = get()

    stopGPS()

    if (mapInstance) {
      if (routeLayer) {
        mapInstance.removeLayer(routeLayer)
        routeLayer = null
      }
      if (userMarker) {
        mapInstance.removeLayer(userMarker)
        userMarker = null
      }
      mapInstance.setView([40.416775, -3.70379], 6)
    }

    set({
      routePoints: [],
      totalDist: 0,
      fileName: null,
      stats: { alt: null, speed: null, dist: 0, remain: 0, progress: 0, gradient: null },
      isOffRoute: false,
    })

    const input = document.getElementById('gpx-input') as HTMLInputElement | null
    if (input) input.value = ''
  },

  handleFile: (file: File) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const pts = parseGPX(ev.target?.result as string)
      if (!pts.length) {
        alert('No se encontraron puntos de track en el archivo GPX.')
        return
      }

      const { mapInstance } = get()
      if (!mapInstance) return

      // Lógica de Leaflet
      if (routeLayer) mapInstance.removeLayer(routeLayer)
      routeLayer = L.polyline(
        pts.map((p) => [p.lat, p.lng]),
        { color: '#D84315', weight: 3, opacity: 1 },
      ).addTo(mapInstance)

      mapInstance.fitBounds(routeLayer.getBounds(), { padding: [40, 40] })

      const dist = totalDistanceKm(pts)

      set((state) => ({
        routePoints: pts,
        totalDist: dist,
        fileName: file.name,
        stats: {
          ...state.stats,
          remain: parseFloat(dist.toFixed(1)),
          dist: 0,
          progress: 0,
        },
      }))
    }
    reader.readAsText(file)
  },

  startGPS: () => {
    const { totalDist, mapInstance } = get()

    Sentry.addBreadcrumb({
      category: 'gps',
      message: 'inicia GPS',
      level: 'info',
    })

    if (!navigator.geolocation) {
      alert('Geolocalización no disponible.')
      return
    }

    set({ gpsStatus: 'searching' })

    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        // this altitude in moviles is comming as null
        const { latitude: lat, longitude: lng, altitude, speed } = pos.coords

        // --- LÓGICA DE CACHÉ DE ALTITUD ---
        let finalAltitude: number | null = null
        const currentPosForCache = { lat, lng, ele: 0 }

        if (
          lastFetchedLocation &&
          haversineKm(lastFetchedLocation, currentPosForCache) < MIN_DISTANCE_KILOMETERS_UPDATE
        ) {
          // Usamos la altitud guardada en caché
          finalAltitude = lastFetchedLocation.ele
        } else {
          // Si no hay caché o se movió > 20m, llamamos a la API
          const altitudeTerrain = await getElevation(lat, lng)
          // Si la API falla, intentamos usar la del GPS o la última de la caché
          finalAltitude = altitudeTerrain ?? altitude ?? lastFetchedLocation?.ele ?? null

          Sentry.addBreadcrumb({
            category: 'gps',
            message: 'GPS altitudes',
            level: 'info',
            data: {
              lat,
              lng,
              altitude,
              altitudeTerrain,
              lastFetchedLocation,
              accuracy: pos.coords.accuracy,
            },
          })

          if (finalAltitude !== null) {
            lastFetchedLocation = { lat, lng, ele: finalAltitude }
          }
        }

        Sentry.addBreadcrumb({
          category: 'gps',
          message: 'GPS position received',
          level: 'info',
          data: {
            lat,
            lng,
            altitude: altitude !== null ? altitude : 'sin_datos',
            lastFetchedLocation,
            speed,
            accuracy: pos.coords.accuracy,
          },
        })

        const speedKmh = speed ? speed * 3.6 : 0

        if (speedKmh >= 3) {
          if (stillTimer) {
            clearTimeout(stillTimer)
            stillTimer = null
          }
          if (!manualLockTimer) {
            set({ isMapMaximized: true })
          }
        } else {
          // Quieto — esperar 10 segundos antes de minimizar
          if (!stillTimer) {
            stillTimer = setTimeout(() => {
              set({ isMapMaximized: false })
              stillTimer = null
            }, 10000)
          }
        }

        set((state) => ({
          gpsStatus: 'active',
          currentPos: { lat, lng, ele: finalAltitude ?? 0 },
          stats: {
            ...state.stats,
            alt: finalAltitude ? Math.round(finalAltitude) : null,
            speed: speed ? parseFloat((speed * 3.6).toFixed(1)) : null,
          },
        }))

        if (!mapInstance) {
          return
        }

        const icon = L.divIcon({
          className: '',
          html: `<div style="width:14px;height:14px;background:#D84315;border:2px solid #e8e4dc;border-radius:50%"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        })

        if (!userMarker) {
          userMarker = L.marker([lat, lng], { icon }).addTo(mapInstance)
        } else {
          userMarker.setLatLng([lat, lng])
        }

        // auto follow when enabled
        const { isFollowing } = get()
        if (isFollowing) {
          mapInstance.setView([lat, lng], mapInstance.getZoom(), { animate: true })
        }

        const userPos: RoutePoint = { lat, lng, ele: finalAltitude ?? prevUserPos?.ele ?? 0 }

        const hasReliableElevation = finalAltitude !== null
        const gradient =
          prevUserPos && hasReliableElevation ? calcGradientPct(prevUserPos, userPos) : null // ← no mostrar 0, mostrar null (sin dato)
        prevUserPos = userPos

        Sentry.addBreadcrumb({
          category: 'gps',
          message: 'Calculated gradient and user position',
          level: 'info',
          data: {
            gradient,
            userPos,
          },
        })

        const currentRoutePoints = get().routePoints

        if (currentRoutePoints.length > 1) {
          const update = updateRouteTracking({
            routePoints: currentRoutePoints,
            totalDistKm: totalDist,
            userPos,
            offRouteThresholdMeters: 50,
          })

          set((state) => ({
            stats: {
              ...state.stats,
              dist: update.traveledKm,
              remain: update.remainKm,
              progress: update.progressPct,
              gradient: gradient !== null ? parseFloat(gradient.toFixed(1)) : null,
            },
            isOffRoute: update.isOffRoute,
          }))
        } else {
          set((state) => ({
            stats: {
              ...state.stats,
              gradient: gradient !== null ? parseFloat(gradient.toFixed(1)) : null,
            },
          }))
        }
      },
      (err) => {
        set({ gpsStatus: 'error' })
        console.error('GPS Error Detallado:', err.message) // Usa err.message directamente

        // Opcional: Reportar a Sentry el error real de hardware
        Sentry.captureException(err, {
          tags: { context: 'geolocation_watch' },
          extra: { code: err.code },
        })
      },
      { enableHighAccuracy: true, maximumAge: 2000 },
    )

    watchId = id
    set({ isTracking: true })
  },

  centerMap: () => {
    const { mapInstance } = get()
    if (!mapInstance) {
      return
    }

    if (userMarker) {
      mapInstance.setView(userMarker.getLatLng(), 15, { animate: true })
    } else if (routeLayer) {
      mapInstance.fitBounds(routeLayer.getBounds(), { padding: [40, 40] })
    }
  },

  setFollowing: (value) => set({ isFollowing: value }),

  setHoverMarker: (point: RoutePoint | null) => {
    const { mapInstance } = get()
    if (!mapInstance) {
      return
    }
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

  // --- OFFLINE ACTIONS ---

  setOfflineTileLayer: (layer) => set({ offlineTileLayer: layer }),

  refreshStorageInfo: async () => {
    try {
      const count = await getStorageLength()
      set({ offlineStoredTiles: count })
    } catch {
      /* IndexedDB unavailable */
    }
  },

  downloadRouteTiles: async () => {
    const { mapInstance, offlineTileLayer } = get()
    if (!mapInstance || !offlineTileLayer || !routeLayer) {
      return
    }

    const bounds = routeLayer.getBounds()
    if (!bounds.isValid()) {
      return
    }

    // Zoom levels for mountain biking
    const zoomLevels = [13, 14, 15, 16]

    const allTiles = zoomLevels.flatMap((zoom) => {
      const pixelBounds = L.bounds(
        mapInstance.project(bounds.getNorthWest(), zoom),
        mapInstance.project(bounds.getSouthEast(), zoom),
      )
      return offlineTileLayer.getTileUrls(pixelBounds, zoom)
    })

    if (allTiles.length === 0) {
      return
    }

    set({ offlineStatus: 'downloading', offlineProgress: 0 })

    let completed = 0
    const total = allTiles.length
    const PARALLEL = 6

    try {
      // Download in parallel batches
      for (let i = 0; i < total; i += PARALLEL) {
        const batch = allTiles.slice(i, i + PARALLEL)
        await Promise.all(
          batch.map(async (tile) => {
            try {
              const blob = await downloadTile(tile.url)
              await saveTile(tile, blob)
            } catch {
              /* tile individual failed, continue */
            }
            completed++
            set({ offlineProgress: Math.round((completed / total) * 100) })
          }),
        )
      }

      const storedCount = await getStorageLength()
      set({
        offlineStatus: 'done',
        offlineProgress: 100,
        offlineStoredTiles: storedCount,
      })
    } catch {
      set({ offlineStatus: 'error' })
    }
  },

  clearOfflineTiles: async () => {
    try {
      await truncate()
      set({
        offlineStoredTiles: 0,
        offlineStatus: 'idle',
        offlineProgress: 0,
      })
    } catch {
      set({ offlineStatus: 'error' })
    }
  },

  loadRoute: (pts: RoutePoint[]) => {
    const { mapInstance } = get()
    if (!mapInstance) return

    if (routeLayer) mapInstance.removeLayer(routeLayer)
    routeLayer = L.polyline(
      pts.map((p) => [p.lat, p.lng]),
      { color: '#D84315', weight: 3, opacity: 1 },
    ).addTo(mapInstance)
    mapInstance.fitBounds(routeLayer.getBounds(), { padding: [40, 40] })

    const dist = totalDistanceKm(pts)
    set((state) => ({
      routePoints: pts,
      totalDist: dist,
      fileName: 'ruta creada',
      stats: {
        ...state.stats,
        remain: parseFloat(dist.toFixed(1)),
        dist: 0,
        progress: 0,
      },
    }))
  },

  setMapMaximized: (value) => {
    set({ isMapMaximized: value })

    // Si el usuario minimiza manualmente...
    if (value === false) {
      // Limpiamos cualquier bloqueo anterior
      if (manualLockTimer) {
        clearTimeout(manualLockTimer)
      }

      // Creamos un bloqueo de 10 segundos (ajusta el tiempo a tu gusto)
      manualLockTimer = setTimeout(() => {
        manualLockTimer = null
      }, 10000)
    } else {
      // Si maximiza manualmente, liberamos el bloqueo para que la lógica automática siga
      if (manualLockTimer) {
        clearTimeout(manualLockTimer)
        manualLockTimer = null
      }
    }
  },
}))

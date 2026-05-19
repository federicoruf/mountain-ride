// utils/gpsSimulator.ts
import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'

export function startGPXSimulation(points: RoutePoint[], intervalMs = 800) {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === 'production') return () => {}

  let index = 0
  let timerId: ReturnType<typeof setInterval>

  const original = navigator.geolocation.watchPosition.bind(navigator.geolocation)
  let storedSuccess: PositionCallback | null = null

  navigator.geolocation.watchPosition = (success, error, options) => {
    storedSuccess = success
    return 0
  }

  // eslint-disable-next-line prefer-const
  timerId = setInterval(() => {
    if (!storedSuccess || index >= points.length) {
      clearInterval(timerId)
      navigator.geolocation.watchPosition = original
      return
    }
    const p = points[index++]
    const geolocationPosition = {
      coords: {
        latitude: p.lat,
        longitude: p.lng,
        altitude: p.ele ?? null,
        speed: 14 / 3.6, // ~14 km/h MTB
        accuracy: 4,
        altitudeAccuracy: null,
        heading: null,
      },
      timestamp: Date.now(),
    } as GeolocationPosition
    storedSuccess(geolocationPosition)
    console.log('GPX SIMULATOR', geolocationPosition)
  }, intervalMs)

  return () => {
    clearInterval(timerId)
    navigator.geolocation.watchPosition = original
  }
}

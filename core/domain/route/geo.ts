import type { RoutePoint } from './RoutePoint.entity'
import * as Sentry from '@sentry/nextjs'

export function haversineKm(a: RoutePoint, b: RoutePoint): number {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
}

export function totalDistanceKm(points: RoutePoint[]): number {
  return points.reduce((acc, pt, i) => (i === 0 ? 0 : acc + haversineKm(points[i - 1], pt)), 0)
}

// Note: This keeps the same equirectangular-ish approximation the UI used before
// (treating lat/lng as x/y) so behavior doesn't change during migration.
export function distancePointToSegmentMeters(p: RoutePoint, a: RoutePoint, b: RoutePoint): number {
  const dx = b.lat - a.lat
  const dy = b.lng - a.lng
  if (dx === 0 && dy === 0) return haversineKm(p, a) * 1000
  let t = ((p.lat - a.lat) * dx + (p.lng - a.lng) * dy) / (dx * dx + dy * dy)
  t = Math.max(0, Math.min(1, t))
  return haversineKm(p, { lat: a.lat + t * dx, lng: a.lng + t * dy, ele: 0 }) * 1000
}

export function nearestSegment(
  pos: RoutePoint,
  points: RoutePoint[],
): { idx: number; distMeters: number } {
  let minD = Infinity
  let idx = 0
  for (let i = 0; i < points.length - 1; i++) {
    const d = distancePointToSegmentMeters(pos, points[i], points[i + 1])
    if (d < minD) {
      minD = d
      idx = i
    }
  }
  return { idx, distMeters: minD }
}

export function calcGradientPct(from: RoutePoint, to: RoutePoint): number {
  const distM = haversineKm(from, to) * 1000

  Sentry.addBreadcrumb({
    category: 'gps',
    message: 'Calculate haversineKm',
    level: 'info',
    data: {
      from,
      to,
      distM,
    },
  })

  if (distM < 1) {
    return 0
  }
  const eleDiff = to.ele - from.ele

  Sentry.addBreadcrumb({
    category: 'gps',
    message: 'Calculate haversineKm - eleDiff',
    level: 'info',
    data: {
      eleDiff,
      distM,
    },
  })

  return (eleDiff / distM) * 100
}

export function getTrackGradientAt(userPos: RoutePoint, routePoints: RoutePoint[]): number | null {
  if (routePoints.length < 2) return null

  // Encontrar el punto del track más cercano al usuario
  let minDist = Infinity
  let closestIdx = 0
  for (let i = 0; i < routePoints.length; i++) {
    const d = haversineKm(userPos, routePoints[i])
    if (d < minDist) {
      minDist = d
      closestIdx = i
    }
  }

  const WINDOW = 3
  const prevIdx = Math.max(0, closestIdx - WINDOW)
  const nextIdx = Math.min(routePoints.length - 1, closestIdx + WINDOW)

  const prev = routePoints[prevIdx]
  const next = routePoints[nextIdx]

  const distKm = haversineKm(prev, next)
  if (distKm < 0.001) return null

  const eleChange = next.ele - prev.ele
  const gradient = (eleChange / (distKm * 1000)) * 100

  if (Math.abs(gradient) > 35) return null

  return gradient
}

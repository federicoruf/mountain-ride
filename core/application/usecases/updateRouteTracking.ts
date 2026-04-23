import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import { nearestSegment, totalDistanceKm } from '@/core/domain/route/geo'

export type RouteTrackingUpdate = {
  traveledKm: number
  remainKm: number
  progressPct: number
  offRouteDistMeters: number | null
  isOffRoute: boolean
}

function round1(n: number): number {
  return parseFloat(n.toFixed(1))
}

export function updateRouteTracking(params: {
  routePoints: RoutePoint[]
  totalDistKm: number
  userPos: RoutePoint
  offRouteThresholdMeters?: number
}): RouteTrackingUpdate {
  const { routePoints, totalDistKm, userPos, offRouteThresholdMeters = 50 } = params

  if (routePoints.length < 2 || totalDistKm <= 0) {
    return {
      traveledKm: 0,
      remainKm: round1(Math.max(0, totalDistKm)),
      progressPct: 0,
      offRouteDistMeters: null,
      isOffRoute: false,
    }
  }

  const { idx, distMeters } = nearestSegment(userPos, routePoints)
  const traveledKm = totalDistanceKm(routePoints.slice(0, idx + 1))
  const progressPct = Math.min(100, (traveledKm / totalDistKm) * 100)

  return {
    traveledKm: round1(traveledKm),
    remainKm: round1(Math.max(0, totalDistKm - traveledKm)),
    progressPct: round1(progressPct),
    offRouteDistMeters: distMeters,
    isOffRoute: distMeters > offRouteThresholdMeters,
  }
}

import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import { insertWaypoint, replaceDestination } from '@/core/domain/route/insertWaypoint'
import { totalDistanceKm } from '@/core/domain/route/geo'

export type WaypointMode = 'waypoint' | 'destination'

export type BuildRouteResult = {
  points: RoutePoint[]
  totalDistKm: number
}

export function buildRoute(
  currentPoints: RoutePoint[],
  newPoint: RoutePoint,
  mode: WaypointMode,
): BuildRouteResult {
  let points: RoutePoint[]

  if (currentPoints.length < 2) {
    // Menos de 2 puntos: añadir directamente sin preguntar
    points = [...currentPoints, newPoint]
  } else if (mode === 'waypoint') {
    points = insertWaypoint(currentPoints, newPoint)
  } else {
    points = replaceDestination(currentPoints, newPoint)
  }

  return {
    points,
    totalDistKm: totalDistanceKm(points),
  }
}

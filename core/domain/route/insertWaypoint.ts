import type { RoutePoint } from './RoutePoint.entity'
import { nearestSegment } from './geo'

/**
 * Inserta un punto de paso en la posición más cercana de la ruta.
 * Busca el segmento más próximo al nuevo punto y lo inserta después de ese segmento.
 */
export function insertWaypoint(points: RoutePoint[], newPoint: RoutePoint): RoutePoint[] {
  if (points.length < 2) return [...points, newPoint]

  const { idx } = nearestSegment(newPoint, points)
  const result = [...points]
  result.splice(idx + 1, 0, newPoint)
  return result
}

/**
 * Reemplaza el último punto (destino B) por uno nuevo.
 * El anterior destino pasa a ser punto de paso.
 */
export function replaceDestination(points: RoutePoint[], newDestination: RoutePoint): RoutePoint[] {
  if (points.length === 0) return [newDestination]
  return [...points.slice(0, -1), newDestination]
}

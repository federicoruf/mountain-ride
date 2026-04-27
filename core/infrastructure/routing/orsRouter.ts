import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import { enrichWithElevation } from '../elevation/openElevation'

const ORS_BASE_URL = 'https://api.openrouteservice.org/v2/directions/cycling-mountain/geojson'

export async function fetchRouteFromORS(points: RoutePoint[]): Promise<RoutePoint[]> {
  const apiKey = process.env.NEXT_PUBLIC_ORS_API_KEY
  if (!apiKey) throw new Error('ORS API key no configurada')

  if (points.length < 2) return points

  const body = {
    coordinates: points.map((p) => [p.lng, p.lat]),
  }

  const response = await fetch(ORS_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: apiKey,
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error(`ORS error: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()

  const coordinates: [number, number][] = data.features[0].geometry.coordinates

  const routePoints = coordinates.map(([lng, lat]) => ({ lat, lng, ele: 0 }))

  try {
    return await enrichWithElevation(routePoints)
  } catch {
    console.warn('No se pudo obtener elevación, usando ele: 0')
    return routePoints
  }
}

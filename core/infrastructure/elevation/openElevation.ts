import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'

const OE_BASE_URL = 'https://api.open-elevation.com/api/v1/lookup'

export async function enrichWithElevation(points: RoutePoint[]): Promise<RoutePoint[]> {
  const locations = points.map((p) => ({ latitude: p.lat, longitude: p.lng }))

  const response = await fetch(OE_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ locations }),
  })

  if (!response.ok) {
    throw new Error(`OpenElevation error: ${response.status}`)
  }

  const data = await response.json()

  return points.map((p, i) => ({
    ...p,
    ele: data.results[i]?.elevation ?? 0,
  }))
}

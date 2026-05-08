import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import * as Sentry from '@sentry/nextjs'

const ORS_BASE_URL = 'https://api.openrouteservice.org/v2/directions/cycling-mountain/geojson'

export async function fetchRouteFromORS(points: RoutePoint[]): Promise<RoutePoint[]> {
  const apiKey = process.env.NEXT_PUBLIC_ORS_API_KEY
  if (!apiKey) {
    throw new Error('ORS API key no configurada')
  }

  if (points.length < 2) {
    return points
  }

  const body = {
    coordinates: points.map((p) => [p.lng, p.lat]),
    elevation: true,
  }

  try {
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
    const coordinates: [number, number, number][] = data.features[0].geometry.coordinates
    const routePoints = coordinates.map(([lng, lat, ele]) => ({ lat, lng, ele }))

    const elevations = routePoints.map((p) => p.ele)
    const minEle = Math.min(...elevations)
    const maxEle = Math.max(...elevations)
    const avgEle = elevations.reduce((sum, e) => sum + e, 0) / elevations.length

    Sentry.captureMessage('ORS routing response successful', {
      level: 'info',
      contexts: {
        ors_response: {
          point_count: routePoints.length,
          elevation_data: {
            min: minEle,
            max: maxEle,
            avg: Math.round(avgEle),
          },
          has_elevation: routePoints.every((p) => p.ele !== null && p.ele !== 0),
        },
      },
      tags: {
        component: 'orsRouter',
        api: 'openrouteservice',
        success: 'true',
      },
    })

    return routePoints
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error'

    // ❌ Log: ORS error
    Sentry.captureException(err, {
      level: 'error',
      contexts: {
        ors_error: {
          error_message: errorMsg,
          point_count: points.length,
          api_url: ORS_BASE_URL,
        },
      },
      tags: {
        component: 'orsRouter',
        api: 'openrouteservice',
        error: 'true',
      },
    })

    throw new Error(`ORS error: ${errorMsg}`)
  }
}

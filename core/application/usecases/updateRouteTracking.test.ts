import { describe, it, expect } from 'vitest'
import { updateRouteTracking } from './updateRouteTracking'
import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'

const madrid: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 0 }
const zaragoza: RoutePoint = { lat: 41.6488, lng: -0.8891, ele: 0 }
const barcelona: RoutePoint = { lat: 41.3851, lng: 2.1734, ele: 0 }

const route = [madrid, zaragoza, barcelona]

describe('updateRouteTracking', () => {
  it('devuelve valores por defecto si la ruta tiene menos de 2 puntos', () => {
    const result = updateRouteTracking({
      routePoints: [madrid],
      totalDistKm: 0,
      userPos: madrid,
    })
    expect(result.traveledKm).toBe(0)
    expect(result.progressPct).toBe(0)
    expect(result.isOffRoute).toBe(false)
    expect(result.offRouteDistMeters).toBeNull()
  })

  it('devuelve valores por defecto si totalDistKm es 0', () => {
    const result = updateRouteTracking({
      routePoints: route,
      totalDistKm: 0,
      userPos: madrid,
    })
    expect(result.traveledKm).toBe(0)
    expect(result.progressPct).toBe(0)
  })

  it('calcula progreso 0 cuando el usuario está en el inicio', () => {
    const result = updateRouteTracking({
      routePoints: route,
      totalDistKm: 800,
      userPos: madrid,
    })
    expect(result.traveledKm).toBe(0)
    expect(result.progressPct).toBe(0)
  })

  it('calcula que el usuario está en ruta cuando está cerca del track', () => {
    const nearRoute: RoutePoint = { lat: 40.42, lng: -3.7, ele: 0 }
    const result = updateRouteTracking({
      routePoints: route,
      totalDistKm: 800,
      userPos: nearRoute,
      offRouteThresholdMeters: 500,
    })
    expect(result.isOffRoute).toBe(false)
  })

  it('detecta cuando el usuario está fuera de ruta', () => {
    const farFromRoute: RoutePoint = { lat: 36.7213, lng: -4.4213, ele: 0 }
    const result = updateRouteTracking({
      routePoints: route,
      totalDistKm: 800,
      userPos: farFromRoute,
      offRouteThresholdMeters: 50,
    })
    expect(result.isOffRoute).toBe(true)
    expect(result.offRouteDistMeters).toBeGreaterThan(50)
  })

  it('el progreso no supera el 100%', () => {
    const pastEnd: RoutePoint = { lat: 41.39, lng: 2.18, ele: 0 }
    const result = updateRouteTracking({
      routePoints: route,
      totalDistKm: 10,
      userPos: pastEnd,
    })
    expect(result.progressPct).toBeLessThanOrEqual(100)
  })

  it('remainKm no es negativo', () => {
    const result = updateRouteTracking({
      routePoints: route,
      totalDistKm: 800,
      userPos: barcelona,
    })
    expect(result.remainKm).toBeGreaterThanOrEqual(0)
  })

  it('usa el umbral por defecto de 50 metros', () => {
    const nearRoute: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 0 }
    const result = updateRouteTracking({
      routePoints: route,
      totalDistKm: 800,
      userPos: nearRoute,
    })
    expect(result.isOffRoute).toBe(false)
  })
})

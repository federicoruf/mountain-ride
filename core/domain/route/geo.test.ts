import { describe, it, expect } from 'vitest'
import { haversineKm, totalDistanceKm, distancePointToSegmentMeters, nearestSegment } from './geo'
import type { RoutePoint } from './RoutePoint.entity'

const madrid: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 0 }
const barcelona: RoutePoint = { lat: 41.3851, lng: 2.1734, ele: 0 }
const zaragoza: RoutePoint = { lat: 41.6488, lng: -0.8891, ele: 0 }

describe('haversineKm', () => {
  it('devuelve 0 cuando los dos puntos son iguales', () => {
    expect(haversineKm(madrid, madrid)).toBe(0)
  })

  it('calcula la distancia Madrid-Barcelona aproximadamente 505km', () => {
    const dist = haversineKm(madrid, barcelona)
    expect(dist).toBeGreaterThan(500)
    expect(dist).toBeLessThan(510)
  })

  it('es simétrica — A→B igual que B→A', () => {
    expect(haversineKm(madrid, barcelona)).toBeCloseTo(haversineKm(barcelona, madrid), 5)
  })
})

describe('totalDistanceKm', () => {
  it('devuelve 0 con array vacío', () => {
    expect(totalDistanceKm([])).toBe(0)
  })

  it('devuelve 0 con un solo punto', () => {
    expect(totalDistanceKm([madrid])).toBe(0)
  })

  it('calcula la distancia total de una ruta de 3 puntos', () => {
    const dist = totalDistanceKm([madrid, zaragoza, barcelona])
    const expected = haversineKm(madrid, zaragoza) + haversineKm(zaragoza, barcelona)
    expect(dist).toBeCloseTo(expected, 5)
  })
})

describe('distancePointToSegmentMeters', () => {
  it('devuelve 0 cuando el punto está en el segmento', () => {
    const mid: RoutePoint = {
      lat: (madrid.lat + barcelona.lat) / 2,
      lng: (madrid.lng + barcelona.lng) / 2,
      ele: 0,
    }
    const dist = distancePointToSegmentMeters(mid, madrid, barcelona)
    expect(dist).toBeLessThan(100)
  })

  it('devuelve distancia positiva cuando el punto está fuera del segmento', () => {
    const dist = distancePointToSegmentMeters(zaragoza, madrid, barcelona)
    expect(dist).toBeGreaterThan(0)
  })

  it('maneja segmento de longitud cero', () => {
    const dist = distancePointToSegmentMeters(barcelona, madrid, madrid)
    expect(dist).toBeGreaterThan(0)
  })
})

describe('nearestSegment', () => {
  const route: RoutePoint[] = [madrid, zaragoza, barcelona]

  it('encuentra el segmento más cercano', () => {
    const nearMadridZaragoza: RoutePoint = { lat: 41.0, lng: -2.0, ele: 0 }
    const { idx } = nearestSegment(nearMadridZaragoza, route)
    expect(idx).toBe(0)
  })

  it('devuelve distancia positiva', () => {
    const { distMeters } = nearestSegment(zaragoza, [madrid, barcelona])
    expect(distMeters).toBeGreaterThan(0)
  })
})

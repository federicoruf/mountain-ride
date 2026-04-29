import { describe, it, expect } from 'vitest'
import {
  haversineKm,
  totalDistanceKm,
  distancePointToSegmentMeters,
  nearestSegment,
  calcGradientPct,
} from './geo'
import type { RoutePoint } from './RoutePoint.entity'

const madrid: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 0 }
const barcelona: RoutePoint = { lat: 41.3851, lng: 2.1734, ele: 0 }
const zaragoza: RoutePoint = { lat: 41.6488, lng: -0.8891, ele: 10 }

describe('haversineKm', () => {
  it('returns 0 when both points are equal', () => {
    expect(haversineKm(madrid, madrid)).toBe(0)
  })

  it('calculates Madrid-Barcelona distance to be approximately 505km', () => {
    const dist = haversineKm(madrid, barcelona)
    expect(dist).toBeGreaterThan(500)
    expect(dist).toBeLessThan(510)
  })

  it('is symmetric — A→B is equal to B→A', () => {
    expect(haversineKm(madrid, barcelona)).toBeCloseTo(haversineKm(barcelona, madrid), 5)
  })
})

describe('totalDistanceKm', () => {
  it('returns 0 with an empty array', () => {
    expect(totalDistanceKm([])).toBe(0)
  })

  it('returns 0 with a single point', () => {
    expect(totalDistanceKm([madrid])).toBe(0)
  })

  it('calculates total distance of a 3-point route', () => {
    const dist = totalDistanceKm([madrid, zaragoza, barcelona])
    const expected = haversineKm(madrid, zaragoza) + haversineKm(zaragoza, barcelona)
    expect(dist).toBeCloseTo(expected, 5)
  })
})

describe('distancePointToSegmentMeters', () => {
  it('returns 0 when the point is on the segment', () => {
    const mid: RoutePoint = {
      lat: (madrid.lat + barcelona.lat) / 2,
      lng: (madrid.lng + barcelona.lng) / 2,
      ele: 0,
    }
    const dist = distancePointToSegmentMeters(mid, madrid, barcelona)
    expect(dist).toBeLessThan(100)
  })

  it('returns a positive distance when the point is outside the segment', () => {
    const dist = distancePointToSegmentMeters(zaragoza, madrid, barcelona)
    expect(dist).toBeGreaterThan(0)
  })

  it('handles zero-length segment', () => {
    const dist = distancePointToSegmentMeters(barcelona, madrid, madrid)
    expect(dist).toBeGreaterThan(0)
  })
})

describe('nearestSegment', () => {
  const route: RoutePoint[] = [madrid, zaragoza, barcelona]

  it('finds the nearest segment', () => {
    const nearMadridZaragoza: RoutePoint = { lat: 41.0, lng: -2.0, ele: 0 }
    const { idx } = nearestSegment(nearMadridZaragoza, route)
    expect(idx).toBe(0)
  })

  it('returns a positive distance', () => {
    const { distMeters } = nearestSegment(zaragoza, [madrid, barcelona])
    expect(distMeters).toBeGreaterThan(0)
  })
})

describe('calcGradientPct', () => {
  it('returns 0 if there is no difference in elevation', () => {
    const dist = calcGradientPct(madrid, barcelona)
    expect(dist).toBe(0)
  })

  it('returns a positive number if there is a difference in elevation', () => {
    const dist = calcGradientPct(madrid, zaragoza)
    expect(dist).toBeGreaterThan(0)
  })

  it('returns negative number if the elevation is decreasing', () => {
    const dist = calcGradientPct(zaragoza, madrid)
    expect(dist).toBeLessThan(0)
  })
})

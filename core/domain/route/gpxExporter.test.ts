import { describe, it, expect } from 'vitest'
import { exportToGPX } from './gpxExporter'
import type { RoutePoint } from './RoutePoint.entity'

const points: RoutePoint[] = [
  { lat: 40.4168, lng: -3.7038, ele: 650 },
  { lat: 41.3851, lng: 2.1734, ele: 12 },
  { lat: 41.6488, lng: -0.8891, ele: 200 },
]

describe('exportToGPX', () => {
  it('generates a valid XML string', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('<?xml version="1.0"')
    expect(xml).toContain('<gpx')
    expect(xml).toContain('</gpx>')
  })

  it('includes all points as trkpt', () => {
    const xml = exportToGPX(points)
    const matches = xml.match(/<trkpt/g)
    expect(matches).toHaveLength(3)
  })

  it('includes correct coordinates', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('lat="40.416800"')
    expect(xml).toContain('lon="-3.703800"')
  })

  it('includes correct elevation', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('<ele>650.0</ele>')
  })

  it('includes route name', () => {
    const xml = exportToGPX(points, 'Mi Ruta Test')
    expect(xml).toContain('<name>Mi Ruta Test</name>')
  })

  it('uses default name if none is provided', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('<name>Mi Ruta</name>')
  })
})

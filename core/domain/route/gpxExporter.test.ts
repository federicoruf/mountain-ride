import { describe, it, expect } from 'vitest'
import { exportToGPX } from './gpxExporter'
import type { RoutePoint } from './RoutePoint.entity'

const points: RoutePoint[] = [
  { lat: 40.4168, lng: -3.7038, ele: 650 },
  { lat: 41.3851, lng: 2.1734, ele: 12 },
  { lat: 41.6488, lng: -0.8891, ele: 200 },
]

describe('exportToGPX', () => {
  it('genera un string XML válido', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('<?xml version="1.0"')
    expect(xml).toContain('<gpx')
    expect(xml).toContain('</gpx>')
  })

  it('incluye todos los puntos como trkpt', () => {
    const xml = exportToGPX(points)
    const matches = xml.match(/<trkpt/g)
    expect(matches).toHaveLength(3)
  })

  it('incluye las coordenadas correctas', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('lat="40.416800"')
    expect(xml).toContain('lon="-3.703800"')
  })

  it('incluye la elevación correcta', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('<ele>650.0</ele>')
  })

  it('incluye el nombre de la ruta', () => {
    const xml = exportToGPX(points, 'Mi Ruta Test')
    expect(xml).toContain('<name>Mi Ruta Test</name>')
  })

  it('usa nombre por defecto si no se pasa', () => {
    const xml = exportToGPX(points)
    expect(xml).toContain('<name>Mi Ruta</name>')
  })
})

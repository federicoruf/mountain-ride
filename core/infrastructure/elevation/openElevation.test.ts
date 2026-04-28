import { describe, it, expect, vi, afterEach } from 'vitest'
import { enrichWithElevation } from './openElevation'
import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'

const madrid: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 0 }
const barcelona: RoutePoint = { lat: 41.3851, lng: 2.1734, ele: 0 }
const zaragoza: RoutePoint = { lat: 41.6488, lng: -0.8891, ele: 0 }

const mockElevationResponse = {
  results: [{ elevation: 650 }, { elevation: 200 }, { elevation: 12 }],
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('enrichWithElevation', () => {
  it('enriquece los puntos con elevación real', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockElevationResponse,
    } as Response)

    const result = await enrichWithElevation([madrid, zaragoza, barcelona])

    expect(result[0].ele).toBe(650)
    expect(result[1].ele).toBe(200)
    expect(result[2].ele).toBe(12)
  })

  it('mantiene lat y lng originales', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockElevationResponse,
    } as Response)

    const result = await enrichWithElevation([madrid, zaragoza, barcelona])

    expect(result[0].lat).toBe(madrid.lat)
    expect(result[0].lng).toBe(madrid.lng)
  })

  it('llama a la URL correcta de OpenElevation', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockElevationResponse,
    } as Response)

    await enrichWithElevation([madrid, zaragoza, barcelona])

    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.open-elevation.com/api/v1/lookup')
  })

  it('envía las coordenadas en formato {latitude, longitude}', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockElevationResponse,
    } as Response)

    await enrichWithElevation([madrid, barcelona])

    const body = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
    expect(body.locations[0]).toEqual({ latitude: madrid.lat, longitude: madrid.lng })
    expect(body.locations[1]).toEqual({ latitude: barcelona.lat, longitude: barcelona.lng })
  })

  it('usa ele: 0 como fallback si falta un resultado', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [{ elevation: 650 }, null] }),
    } as Response)

    const result = await enrichWithElevation([madrid, barcelona])

    expect(result[0].ele).toBe(650)
    expect(result[1].ele).toBe(0)
  })

  it('lanza error si la respuesta no es ok', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Server Error',
    } as Response)

    await expect(enrichWithElevation([madrid, barcelona])).rejects.toThrow(
      'OpenElevation error: 500',
    )
  })

  it('devuelve array vacío si no hay puntos', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [] }),
    } as Response)

    const result = await enrichWithElevation([])
    expect(result).toHaveLength(0)
  })
})

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fetchRouteFromORS } from './orsRouter'
import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'

const madrid: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 650 }
const barcelona: RoutePoint = { lat: 41.3851, lng: 2.1734, ele: 10 }

const mockORSResponse = {
  features: [
    {
      geometry: {
        coordinates: [
          [-3.7038, 40.4168, 650],
          [-3.5, 40.8, 800],
          [-2.0, 41.1, 920],
          [2.1734, 41.3851, 12],
        ],
      },
    },
  ],
}

const mockElevationResponse = {
  results: [{ elevation: 650 }, { elevation: 800 }, { elevation: 920 }, { elevation: 12 }],
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_ORS_API_KEY', 'test-api-key')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('fetchRouteFromORS', () => {
  it('lanza error si no hay API key', async () => {
    vi.stubEnv('NEXT_PUBLIC_ORS_API_KEY', '')
    await expect(fetchRouteFromORS([madrid, barcelona])).rejects.toThrow(
      'ORS API key no configurada',
    )
  })

  it('devuelve los puntos originales si hay menos de 2', async () => {
    const result = await fetchRouteFromORS([madrid])
    expect(result).toEqual([madrid])
  })

  it('devuelve array vacío si no hay puntos', async () => {
    const result = await fetchRouteFromORS([])
    expect(result).toEqual([])
  })

  it('llama a fetch con el método POST y la URL correcta', async () => {
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => mockORSResponse } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => mockElevationResponse } as Response)

    await fetchRouteFromORS([madrid, barcelona])

    expect(fetchSpy.mock.calls[0][0]).toBe(
      'https://api.openrouteservice.org/v2/directions/cycling-mountain/geojson',
    )
  })

  it('envía las coordenadas en formato [lng, lat]', async () => {
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => mockORSResponse } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => mockElevationResponse } as Response)

    await fetchRouteFromORS([madrid, barcelona])

    const body = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
    expect(body.coordinates[0]).toEqual([madrid.lng, madrid.lat])
    expect(body.coordinates[1]).toEqual([barcelona.lng, barcelona.lat])
  })

  it('devuelve puntos con elevación real', async () => {
    vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => mockORSResponse } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => mockElevationResponse } as Response)

    const result = await fetchRouteFromORS([madrid, barcelona])
    console.log('🚀 ~ result:', result)

    expect(result[0].ele).toBe(650)
    expect(result[3].ele).toBe(12)
  })

  it.skip('usa ele: 0 como fallback si OpenElevation falla', async () => {
    vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => mockORSResponse } as Response)
      .mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Server Error' } as Response)

    const result = await fetchRouteFromORS([madrid, barcelona])

    expect(result.every((p) => p.ele === 0)).toBe(true)
  })

  it('lanza error si ORS no responde ok', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
    } as Response)

    await expect(fetchRouteFromORS([madrid, barcelona])).rejects.toThrow('ORS error: 429')
  })

  it('incluye el Authorization header con la API key', async () => {
    const fetchSpy = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => mockORSResponse } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => mockElevationResponse } as Response)

    await fetchRouteFromORS([madrid, barcelona])

    const headers = (fetchSpy.mock.calls[0][1] as RequestInit).headers as Record<string, string>
    expect(headers['Authorization']).toBe('test-api-key')
  })
})

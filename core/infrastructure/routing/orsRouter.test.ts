import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fetchRouteFromORS } from './orsRouter'
import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'

const madrid: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 0 }
const barcelona: RoutePoint = { lat: 41.3851, lng: 2.1734, ele: 0 }

const mockORSResponse = {
  features: [
    {
      geometry: {
        coordinates: [
          [-3.7038, 40.4168],
          [-3.5, 40.8],
          [-2.0, 41.1],
          [2.1734, 41.3851],
        ],
      },
    },
  ],
}

beforeEach(() => {
  // Simular API key en el entorno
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
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockORSResponse,
    } as Response)

    await fetchRouteFromORS([madrid, barcelona])

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.openrouteservice.org/v2/directions/cycling-mountain/geojson',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('envía las coordenadas en formato [lng, lat]', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockORSResponse,
    } as Response)

    await fetchRouteFromORS([madrid, barcelona])

    const body = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
    expect(body.coordinates[0]).toEqual([madrid.lng, madrid.lat])
    expect(body.coordinates[1]).toEqual([barcelona.lng, barcelona.lat])
  })

  it('convierte las coordenadas de respuesta a RoutePoint[]', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockORSResponse,
    } as Response)

    const result = await fetchRouteFromORS([madrid, barcelona])

    expect(result).toHaveLength(4)
    expect(result[0]).toEqual({ lat: 40.4168, lng: -3.7038, ele: 667 })
    expect(result[3]).toEqual({ lat: 41.3851, lng: 2.1734, ele: 26 })
  })

  it('lanza error si la respuesta no es ok', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests',
    } as Response)

    await expect(fetchRouteFromORS([madrid, barcelona])).rejects.toThrow('ORS error: 429')
  })

  it('incluye el Authorization header con la API key', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => mockORSResponse,
    } as Response)

    await fetchRouteFromORS([madrid, barcelona])

    const headers = (fetchSpy.mock.calls[0][1] as RequestInit).headers as Record<string, string>
    expect(headers['Authorization']).toBe('test-api-key')
  })
})

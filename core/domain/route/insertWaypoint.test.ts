import { describe, it, expect } from 'vitest'
import { insertWaypoint, replaceDestination } from './insertWaypoint'
import type { RoutePoint } from './RoutePoint.entity'

const madrid: RoutePoint = { lat: 40.4168, lng: -3.7038, ele: 0 }
const barcelona: RoutePoint = { lat: 41.3851, lng: 2.1734, ele: 0 }
const zaragoza: RoutePoint = { lat: 41.6488, lng: -0.8891, ele: 0 }
const valencia: RoutePoint = { lat: 39.4699, lng: -0.3763, ele: 0 }

describe('insertWaypoint', () => {
  it('añade el punto al final si hay menos de 2 puntos', () => {
    const result = insertWaypoint([madrid], zaragoza)
    expect(result).toHaveLength(2)
    expect(result[1]).toEqual(zaragoza)
  })

  it('inserta el punto en el segmento más cercano', () => {
    const route = [madrid, barcelona]
    const result = insertWaypoint(route, zaragoza)
    expect(result).toHaveLength(3)
    expect(result[0]).toEqual(madrid)
    expect(result[2]).toEqual(barcelona)
    expect(result[1]).toEqual(zaragoza)
  })

  it('no muta el array original', () => {
    const route = [madrid, barcelona]
    insertWaypoint(route, zaragoza)
    expect(route).toHaveLength(2)
  })

  it('inserta en la posición correcta con ruta de 3 puntos', () => {
    const route = [madrid, zaragoza, barcelona]
    const nearZaragozaBarcelona: RoutePoint = { lat: 41.5, lng: 0.5, ele: 0 }
    const result = insertWaypoint(route, nearZaragozaBarcelona)
    expect(result).toHaveLength(4)
    expect(result[2]).toEqual(nearZaragozaBarcelona)
  })
})

describe('replaceDestination', () => {
  it('devuelve solo el nuevo punto si el array está vacío', () => {
    const result = replaceDestination([], valencia)
    expect(result).toEqual([valencia])
  })

  it('el anterior destino pasa a ser punto de paso', () => {
    const route = [madrid, barcelona]
    const result = replaceDestination(route, valencia)
    expect(result).toHaveLength(3)
    expect(result[0]).toEqual(madrid)
    expect(result[1]).toEqual(barcelona)
    expect(result[2]).toEqual(valencia)
  })

  it('no muta el array original', () => {
    const route = [madrid, barcelona]
    replaceDestination(route, valencia)
    expect(route).toHaveLength(2)
  })

  it('con un solo punto añade el nuevo como destino', () => {
    const result = replaceDestination([madrid], barcelona)
    expect(result).toHaveLength(2)
    expect(result[1]).toEqual(barcelona)
  })
})

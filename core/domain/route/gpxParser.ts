// core/domain/route/gpxParser.ts
import type { RoutePoint } from './RoutePoint.entity'

export function parseGPX(xmlString: string): RoutePoint[] {
  const parser = new DOMParser()
  const xml = parser.parseFromString(xmlString, 'text/xml')
  const trkpts = xml.querySelectorAll('trkpt')
  if (!trkpts.length) return []

  return Array.from(trkpts).map((pt) => ({
    lat: parseFloat(pt.getAttribute('lat')!),
    lng: parseFloat(pt.getAttribute('lon')!),
    ele: parseFloat(pt.querySelector('ele')?.textContent || '0'),
  }))
}

import type { RoutePoint } from './RoutePoint.entity'
import * as Sentry from '@sentry/nextjs'

export function exportToGPX(points: RoutePoint[], routeName = 'Mi Ruta'): string {
  const now = new Date().toISOString()

  const trkpts = points
    .map(
      (p) =>
        `    <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lng.toFixed(6)}">
      <ele>${p.ele.toFixed(1)}</ele>
    </trkpt>`,
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="GPX/Guide"
  xmlns="http://www.topografix.com/GPX/1/1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1
    http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>${routeName}</name>
    <time>${now}</time>
  </metadata>
  <trk>
    <name>${routeName}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`
}

export function downloadGPX(points: RoutePoint[], routeName = 'mi-ruta'): void {
  try {
    const xml = exportToGPX(points, routeName)
    const blob = new Blob([xml], { type: 'application/gpx+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${routeName}.gpx`
    a.click()
    URL.revokeObjectURL(url)

    Sentry.captureMessage('GPX exported successfully', {
      level: 'info',
      contexts: {
        export: {
          point_count: points.length,
          file_name: routeName,
          has_elevation_data: points.every((p) => p.ele !== 0),
          elevation_range: {
            min: Math.min(...points.map((p) => p.ele)),
            max: Math.max(...points.map((p) => p.ele)),
          },
        },
      },
      tags: {
        component: 'gpxExporter',
        action: 'export_gpx',
      },
    })
  } catch (error) {
    // ❌ Log: GPX export error
    Sentry.captureException(error, {
      level: 'error',
      contexts: {
        export: {
          point_count: points.length,
          file_name: routeName,
        },
      },
      tags: {
        component: 'gpxExporter',
        action: 'export_gpx',
        error: 'true',
      },
    })
  }
}

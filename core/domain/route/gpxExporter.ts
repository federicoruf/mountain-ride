import type { RoutePoint } from './RoutePoint.entity'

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
  const xml = exportToGPX(points, routeName)
  const blob = new Blob([xml], { type: 'application/gpx+xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${routeName}.gpx`
  a.click()
  URL.revokeObjectURL(url)
}

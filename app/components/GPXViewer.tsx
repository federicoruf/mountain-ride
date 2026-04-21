'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix iconos Leaflet en Next.js
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: '/leaflet/marker-icon.png',
  iconRetinaUrl: '/leaflet/marker-icon-2x.png',
  shadowUrl: '/leaflet/marker-shadow.png',
})

interface RoutePoint {
  lat: number
  lng: number
  ele: number
}

interface Stats {
  alt: number | null
  speed: number | null
  dist: number
  remain: number
  progress: number
}

export default function GPXViewer() {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const routeLayerRef = useRef<L.Polyline | null>(null)
  const userMarkerRef = useRef<L.Marker | null>(null)
  const watchIdRef = useRef<number | null>(null)

  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([])
  const [totalDist, setTotalDist] = useState(0)
  const [stats, setStats] = useState<Stats>({ alt: null, speed: null, dist: 0, remain: 0, progress: 0 })
  const [isTracking, setIsTracking] = useState(false)
  const [isOffRoute, setIsOffRoute] = useState(false)
  const [gpsStatus, setGpsStatus] = useState<'inactive' | 'searching' | 'active' | 'error'>('inactive')
  const [fileName, setFileName] = useState<string | null>(null)

  // Inicializar mapa
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return

    const map = L.map(mapRef.current).setView([40.416775, -3.70379], 6)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)
    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])

  // Haversine — distancia entre dos puntos en km
  const haversine = (a: RoutePoint, b: RoutePoint): number => {
    const R = 6371
    const dLat = (b.lat - a.lat) * Math.PI / 180
    const dLng = (b.lng - a.lng) * Math.PI / 180
    const x = Math.sin(dLat / 2) ** 2 +
      Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
  }

  const calcTotalDist = (pts: RoutePoint[]): number =>
    pts.reduce((acc, pt, i) => i === 0 ? 0 : acc + haversine(pts[i - 1], pt), 0)

  const distToSegment = (p: RoutePoint, a: RoutePoint, b: RoutePoint): number => {
    const dx = b.lat - a.lat, dy = b.lng - a.lng
    if (dx === 0 && dy === 0) return haversine(p, a) * 1000
    let t = ((p.lat - a.lat) * dx + (p.lng - a.lng) * dy) / (dx * dx + dy * dy)
    t = Math.max(0, Math.min(1, t))
    return haversine(p, { lat: a.lat + t * dx, lng: a.lng + t * dy, ele: 0 }) * 1000
  }

  const nearestSegment = (pos: RoutePoint, pts: RoutePoint[]) => {
    let minD = Infinity, idx = 0
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(pos, pts[i], pts[i + 1])
      if (d < minD) { minD = d; idx = i }
    }
    return { idx, dist: minD }
  }

  // Cargar GPX
  const handleFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const parser = new DOMParser()
      const xml = parser.parseFromString(ev.target?.result as string, 'text/xml')
      const trkpts = xml.querySelectorAll('trkpt')
      if (!trkpts.length) { alert('No se encontraron puntos de track en el archivo GPX.'); return }

      const pts: RoutePoint[] = Array.from(trkpts).map(pt => ({
        lat: parseFloat(pt.getAttribute('lat')!),
        lng: parseFloat(pt.getAttribute('lon')!),
        ele: parseFloat(pt.querySelector('ele')?.textContent || '0'),
      }))

      const map = mapInstanceRef.current
      if (!map) return

      if (routeLayerRef.current) map.removeLayer(routeLayerRef.current)
      routeLayerRef.current = L.polyline(pts.map(p => [p.lat, p.lng]), {
        color: '#E65100', weight: 4, opacity: 0.9,
      }).addTo(map)
      map.fitBounds(routeLayerRef.current.getBounds(), { padding: [40, 40] })

      const dist = calcTotalDist(pts)
      setRoutePoints(pts)
      setTotalDist(dist)
      setFileName(file.name)
      setStats(s => ({ ...s, remain: dist, dist: 0, progress: 0 }))
    }
    reader.readAsText(file)
  }

  // GPS
  const startGPS = () => {
    if (!navigator.geolocation) { alert('Geolocalización no disponible.'); return }
    setGpsStatus('searching')
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, altitude, speed } = pos.coords
        setGpsStatus('active')
        setStats(s => ({
          ...s,
          alt: altitude ? Math.round(altitude) : null,
          speed: speed ? parseFloat((speed * 3.6).toFixed(1)) : null,
        }))

        const map = mapInstanceRef.current
        if (!map) return

        const userPos: RoutePoint = { lat, lng, ele: 0 }
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:14px;height:14px;background:#1565C0;border:2.5px solid white;border-radius:50%;box-shadow:0 0 0 3px rgba(21,101,192,0.3)"></div>`,
          iconSize: [14, 14], iconAnchor: [7, 7],
        })

        if (!userMarkerRef.current) {
          userMarkerRef.current = L.marker([lat, lng], { icon }).addTo(map)
        } else {
          userMarkerRef.current.setLatLng([lat, lng])
        }

        if (routePoints.length > 1) {
          const { idx, dist } = nearestSegment(userPos, routePoints)
          const traveled = calcTotalDist(routePoints.slice(0, idx + 1))
          const progress = Math.min(100, (traveled / totalDist) * 100)
          setStats(s => ({
            ...s,
            dist: parseFloat(traveled.toFixed(1)),
            remain: parseFloat(Math.max(0, totalDist - traveled).toFixed(1)),
            progress: parseFloat(progress.toFixed(1)),
          }))
          setIsOffRoute(dist > 50)
        }
      },
      (err) => { setGpsStatus('error'); console.error(err) },
      { enableHighAccuracy: true, maximumAge: 2000 }
    )
    watchIdRef.current = id
    setIsTracking(true)
  }

  const stopGPS = () => {
    if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current)
    watchIdRef.current = null
    setIsTracking(false)
    setGpsStatus('inactive')
  }

  const centerMap = () => {
    const map = mapInstanceRef.current
    if (!map) return
    if (userMarkerRef.current) map.setView(userMarkerRef.current.getLatLng(), 15, { animate: true })
    else if (routeLayerRef.current) map.fitBounds(routeLayerRef.current.getBounds(), { padding: [40, 40] })
  }

  const reset = () => {
    stopGPS()
    const map = mapInstanceRef.current
    if (map) {
      if (routeLayerRef.current) { map.removeLayer(routeLayerRef.current); routeLayerRef.current = null }
      if (userMarkerRef.current) { map.removeLayer(userMarkerRef.current); userMarkerRef.current = null }
      map.setView([40.416775, -3.70379], 6)
    }
    setRoutePoints([])
    setTotalDist(0)
    setFileName(null)
    setStats({ alt: null, speed: null, dist: 0, remain: 0, progress: 0 })
    setIsOffRoute(false)

    const input = document.getElementById('gpx-input') as HTMLInputElement
    if (input) input.value = ''
  }

  const gpsColors = { inactive: '#ccc', searching: '#FF9800', active: '#4CAF50', error: '#F44336' }
  const gpsLabels = { inactive: 'GPS inactivo', searching: 'Buscando señal...', active: 'GPS activo', error: 'Error GPS' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 18, fontWeight: 600 }}>🏔️ GPX Mountain Guide</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#666', background: '#f5f5f5', padding: '4px 10px', borderRadius: 8 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: gpsColors[gpsStatus], display: 'inline-block' }} />
          {gpsLabels[gpsStatus]}
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
        onClick={() => document.getElementById('gpx-input')?.click()}
        style={{ border: '1.5px dashed #ccc', borderRadius: 12, padding: '1.5rem', textAlign: 'center', cursor: 'pointer', background: '#fafafa' }}
      >
        <div style={{ fontSize: 28 }}>🗺</div>
        <p style={{ fontSize: 14, fontWeight: 500, marginTop: 6 }}>
          {fileName ? `✓ ${fileName}` : 'Arrastra tu archivo .gpx aquí'}
        </p>
        <p style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
          {fileName ? `${routePoints.length} puntos · ${totalDist.toFixed(1)} km` : 'o haz clic para seleccionarlo'}
        </p>
        <input id="gpx-input" type="file" accept=".gpx" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
      </div>

      {/* Mapa */}
      <div ref={mapRef} style={{ height: 420, borderRadius: 12, border: '1px solid #e0e0e0' }} />

      {/* Progreso */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 12, color: '#666', whiteSpace: 'nowrap' }}>Progreso</span>
        <div style={{ flex: 1, background: '#e0e0e0', borderRadius: 4, height: 6, overflow: 'hidden' }}>
          <div style={{ width: `${stats.progress}%`, height: '100%', background: '#E65100', borderRadius: 4, transition: 'width 0.3s' }} />
        </div>
        <span style={{ fontSize: 12, color: '#666', whiteSpace: 'nowrap' }}>{stats.progress.toFixed(0)}%</span>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {[
          { label: 'Altitud', value: stats.alt ?? '—', unit: 'm' },
          { label: 'Velocidad', value: stats.speed ?? '—', unit: 'km/h' },
          { label: 'Recorrido', value: stats.dist, unit: 'km' },
          { label: 'Al destino', value: stats.remain, unit: 'km' },
        ].map(s => (
          <div key={s.label} style={{ background: '#f5f5f5', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 11, color: '#999', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
            <div style={{ fontSize: 20, fontWeight: 500, marginTop: 2 }}>{s.value} <span style={{ fontSize: 11, color: '#999' }}>{s.unit}</span></div>
          </div>
        ))}
      </div>

      {/* Alerta fuera de ruta */}
      {isOffRoute && (
        <div style={{ background: '#FFEBEE', border: '1px solid #FFCDD2', color: '#B71C1C', padding: '8px 14px', borderRadius: 10, fontSize: 13, fontWeight: 500 }}>
          ⚠️ Fuera de ruta — más de 50m del track
        </div>
      )}

      {/* Controles */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={isTracking ? stopGPS : startGPS}
          style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#E65100', color: 'white', fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>
          {isTracking ? 'Detener GPS' : 'Activar GPS'}
        </button>
        <button onClick={centerMap}
          style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ddd', background: 'white', fontSize: 13, cursor: 'pointer', color: '#000' }}>
          Centrar mapa
        </button>
        <button onClick={reset}
          style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ddd', background: 'white', fontSize: 13, cursor: 'pointer', color: '#000' }}>
          Resetear
        </button>
      </div>
    </div>
  )
}
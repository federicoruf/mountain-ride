// app/components/GPXViewer.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

delete (L.Icon.Default.prototype as any)._getIconUrl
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

const C = {
  bg: '#0f1012',
  surface: '#161719',
  border: '#2e2d2b',
  text: '#e8e4dc',
  muted: '#8a8680',
  accent: '#D84315',
  alertBg: '#1a1109',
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

  useEffect(() => {
    if (!mapRef.current) return
    if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null }

    const map = L.map(mapRef.current, { zoomControl: false }).setView([40.416775, -3.70379], 6)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    L.control.zoom({ position: 'bottomright' }).addTo(map)
    mapInstanceRef.current = map

    return () => { map.remove(); mapInstanceRef.current = null }
  }, [])

  const haversine = (a: RoutePoint, b: RoutePoint): number => {
    const R = 6371
    const dLat = (b.lat - a.lat) * Math.PI / 180
    const dLng = (b.lng - a.lng) * Math.PI / 180
    const x = Math.sin(dLat / 2) ** 2 +
      Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
  }

  const calcTotalDist = (pts: RoutePoint[]) =>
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
        color: C.accent, weight: 3, opacity: 1,
      }).addTo(map)
      map.fitBounds(routeLayerRef.current.getBounds(), { padding: [40, 40] })

      const dist = calcTotalDist(pts)
      setRoutePoints(pts)
      setTotalDist(dist)
      setFileName(file.name)
      setStats(s => ({ ...s, remain: parseFloat(dist.toFixed(1)), dist: 0, progress: 0 }))
    }
    reader.readAsText(file)
  }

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
          html: `<div style="width:14px;height:14px;background:${C.accent};border:2px solid ${C.text};border-radius:50%"></div>`,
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

  const gpsColors = { inactive: C.border, searching: '#FF9800', active: '#4CAF50', error: '#F44336' }
  const gpsLabels = { inactive: 'GPS inactivo', searching: 'buscando...', active: 'GPS activo', error: 'error GPS' }

  const mono = "var(--font-barlow-condensed), monospace"
  const sans = "var(--font-barlow), sans-serif"

  return (
    <>
      <style>{`
        .leaflet-container { background: #161719 !important; }
        .leaflet-tile { filter: brightness(0.55) saturate(0.4); }
        .leaflet-control-zoom a {
          background: #161719 !important;
          border-color: #2e2d2b !important;
          color: #8a8680 !important;
          font-family: 'Barlow Condensed', sans-serif !important;
        }
        .leaflet-control-attribution {
          background: #0f1012cc !important;
          color: #4a4845 !important;
          font-size: 10px !important;
        }
      `}</style>

      <div style={{ fontFamily: sans, background: C.bg, padding: '1.5rem', minHeight: '100vh', color: C.text }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <span style={{ fontFamily: mono, fontSize: 20, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            GPX<span style={{ color: C.accent }}>/</span>GUIDE
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: mono, fontSize: 12, fontWeight: 500, letterSpacing: '0.08em', color: C.muted, border: `0.5px solid ${C.border}`, padding: '5px 12px', textTransform: 'uppercase' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: gpsColors[gpsStatus], display: 'inline-block', boxShadow: gpsStatus === 'active' ? `0 0 4px ${gpsColors.active}` : 'none' }} />
            {gpsLabels[gpsStatus]}
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
          onClick={() => document.getElementById('gpx-input')?.click()}
          style={{ border: `0.5px solid ${C.border}`, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', cursor: 'pointer', background: C.surface }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, border: `0.5px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.bg, flexShrink: 0 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <div>
              <div style={{ fontFamily: mono, fontSize: 15, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: C.text }}>
                {fileName ?? 'cargar archivo .gpx'}
              </div>
              <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
                {fileName ? `${routePoints.length} pts · ${totalDist.toFixed(1)} km` : 'arrastra o haz clic para seleccionar'}
              </div>
            </div>
          </div>
          {fileName && (
            <div style={{ fontFamily: mono, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', color: C.muted, border: `0.5px solid ${C.border}`, padding: '5px 12px', textTransform: 'uppercase' }}>
              cambiar
            </div>
          )}
          <input id="gpx-input" type="file" accept=".gpx" style={{ display: 'none' }}
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
        </div>

        {/* Mapa */}
        <div ref={mapRef} style={{ height: 380, border: `0.5px solid ${C.border}`, marginBottom: '1rem' }} />

        {/* Progreso */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1rem' }}>
          <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em', color: C.muted, textTransform: 'uppercase', whiteSpace: 'nowrap', minWidth: 72 }}>progreso</span>
          <div style={{ flex: 1, height: 3, background: C.border }}>
            <div style={{ width: `${stats.progress}%`, height: '100%', background: C.accent, transition: 'width 0.3s' }} />
          </div>
          <span style={{ fontFamily: mono, fontSize: 12, fontWeight: 600, color: C.accent, minWidth: 36, textAlign: 'right', letterSpacing: '0.05em' }}>
            {stats.progress.toFixed(0)}%
          </span>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1, background: C.border, border: `0.5px solid ${C.border}`, marginBottom: '1rem' }}>
          {[
            { label: 'altitud', value: stats.alt ?? '—', unit: 'm' },
            { label: 'velocidad', value: stats.speed ?? '—', unit: 'km/h' },
            { label: 'recorrido', value: stats.dist, unit: 'km' },
            { label: 'destino', value: stats.remain, unit: 'km' },
          ].map(s => (
            <div key={s.label} style={{ padding: '14px', background: C.surface }}>
              <div style={{ fontFamily: mono, fontSize: 10, fontWeight: 600, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>{s.label}</div>
              <div>
                <span style={{ fontFamily: mono, fontSize: 28, fontWeight: 700, color: C.text, lineHeight: 1, letterSpacing: '0.02em' }}>{s.value}</span>
                <span style={{ fontFamily: mono, fontSize: 12, color: C.muted, marginLeft: 2 }}>{s.unit}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Alerta fuera de ruta */}
        {isOffRoute && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', border: `0.5px solid ${C.accent}`, background: C.alertBg, marginBottom: '1rem' }}>
            <span style={{ fontSize: 14, flexShrink: 0 }}>⚠</span>
            <span style={{ fontFamily: mono, fontSize: 13, fontWeight: 600, letterSpacing: '0.06em', color: C.accent, textTransform: 'uppercase' }}>
              fuera de ruta — más de 50m del track
            </span>
          </div>
        )}

        {/* Controles */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button onClick={isTracking ? stopGPS : startGPS}
            style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, letterSpacing: '0.1em', padding: '9px 18px', background: C.accent, color: '#fff', border: 'none', cursor: 'pointer', textTransform: 'uppercase' }}>
            {isTracking ? 'detener GPS' : 'activar GPS'}
          </button>
          <button onClick={centerMap}
            style={{ fontFamily: mono, fontSize: 13, fontWeight: 600, letterSpacing: '0.1em', padding: '9px 16px', background: 'transparent', color: C.muted, border: `0.5px solid ${C.border}`, cursor: 'pointer', textTransform: 'uppercase' }}>
            centrar
          </button>
          <button onClick={reset}
            style={{ fontFamily: mono, fontSize: 13, fontWeight: 600, letterSpacing: '0.1em', padding: '9px 16px', background: 'transparent', color: C.muted, border: `0.5px solid ${C.border}`, cursor: 'pointer', textTransform: 'uppercase' }}>
            resetear
          </button>
        </div>

      </div>
    </>
  )
}
// components/shared/GpsDebugOverlay/GpsDebugOverlay.tsx
'use client'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import { useShallow } from 'zustand/shallow'

export default function GpsDebugOverlay() {
  const { gpsStatus, routePoints } = useGPXViewerStore(
    useShallow((s) => ({
      gpsStatus: s.gpsStatus,
      routePoints: s.routePoints,
    })),
  )
  if (process.env.NODE_ENV === 'production') return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 90,
        right: 8,
        background: 'rgba(0,0,0,0.80)',
        color: '#00ff88',
        fontFamily: 'monospace',
        fontSize: 11,
        padding: '8px 12px',
        borderRadius: 8,
        zIndex: 9999,
        pointerEvents: 'none',
        lineHeight: 1.7,
      }}
    >
      <div>
        📍 {gpsStatus.lat?.toFixed(5)}, {gpsStatus.lon?.toFixed(5)}
      </div>
      <div>⚡ {gpsStatus.speed?.toFixed(1) ?? '—'} km/h</div>
      <div>↗️ {gpsStatus.altitude?.toFixed(0) ?? '—'} m</div>
      <div>📶 acc: {gpsStatus.accuracy?.toFixed(0) ?? '—'} m</div>
      <div>🗺️ puntos: {routePoints.length}</div>
    </div>
  )
}

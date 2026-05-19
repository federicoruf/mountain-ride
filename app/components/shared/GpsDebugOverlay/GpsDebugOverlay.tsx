// components/shared/GpsDebugOverlay/GpsDebugOverlay.tsx
'use client'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import { useShallow } from 'zustand/shallow'

export default function GpsDebugOverlay() {
  const { stats, currentPos, routePoints } = useGPXViewerStore(
    useShallow((s) => ({
      stats: s.stats,
      routePoints: s.routePoints,
      currentPos: s.currentPos,
    })),
  )
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === 'production') return null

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
        📍 {currentPos?.lat.toFixed(5)}, {currentPos?.lng.toFixed(5)}
      </div>
      <div>⚡ {stats.speed?.toFixed(1) ?? '—'} km/h</div>
      <div>↗️ {stats.alt?.toFixed(0) ?? '—'} m</div>
      <div>🗺️ puntos: {routePoints.length}</div>
    </div>
  )
}

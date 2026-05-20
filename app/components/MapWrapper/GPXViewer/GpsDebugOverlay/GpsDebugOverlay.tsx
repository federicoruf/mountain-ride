// components/shared/GpsDebugOverlay/GpsDebugOverlay.tsx
'use client'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import { useShallow } from 'zustand/shallow'
import styles from './GpsDebugOverlay.module.css'

export default function GpsDebugOverlay() {
  const { stats, isMapMaximized, currentPos, routePoints } = useGPXViewerStore(
    useShallow((s) => ({
      stats: s.stats,
      isMapMaximized: s.isMapMaximized,
      routePoints: s.routePoints,
      currentPos: s.currentPos,
    })),
  )

  const isProduction = process.env.NEXT_PUBLIC_VERCEL_ENV === 'production'
  //if not isMapMaximized and is vercel production, do not show debug info
  if (isProduction && !isMapMaximized) {
    return null
  }
  if (isProduction && isMapMaximized) {
    return (
      <div className={styles.overlay}>
        <div>↗️ {stats?.alt ?? '—'} m</div>
        <div>⚡ {stats.speed ?? '—'} km/h</div>
        <div>📍 {stats.dist ?? '—'} kms</div>
        <div>⛰️ {stats.gradient} %</div>
      </div>
    )
  }

  return (
    <div className={styles.overlay}>
      <div>
        📍 {currentPos?.lat.toFixed(5)}, {currentPos?.lng.toFixed(5)}
      </div>
      <div>⚡ {stats.speed?.toFixed(1) ?? '—'} km/h</div>
      <div>↗️ {stats.alt?.toFixed(0) ?? '—'} m</div>
      <div>🗺️ puntos: {routePoints.length}</div>
    </div>
  )
}

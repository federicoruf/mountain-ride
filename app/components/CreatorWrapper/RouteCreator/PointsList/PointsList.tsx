'use client'

import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useShallow } from 'zustand/shallow'
import styles from './PointsList.module.css'
import { haversineKm } from '@/core/domain/route/geo'

export default function PointsList() {
  const { points, removePoint } = useRouteCreatorStore(
    useShallow((state) => ({
      points: state.points,
      removePoint: state.removePoint,
    })),
  )

  if (points.length === 0) return null

  const getLabel = (i: number) => {
    if (i === 0) return 'A'
    if (i === points.length - 1) return 'B'
    return String(i).padStart(2, '0')
  }

  const getDist = (i: number) => {
    if (i === 0) return 'inicio'
    const d = haversineKm(points[i - 1], points[i])
    return `+${d.toFixed(1)} km`
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>puntos de ruta</div>
      {points.map((p, i) => (
        <div key={i} className={styles.row}>
          <span
            className={`${styles.idx} ${i === 0 || i === points.length - 1 ? styles.idxAccent : ''}`}
          >
            {getLabel(i)}
          </span>
          <span className={styles.coords}>
            {p.lat.toFixed(4)}° N, {p.lng.toFixed(4)}° E
          </span>
          <span className={styles.dist}>{getDist(i)}</span>
          <button className={styles.del} onClick={() => removePoint(i)}>
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

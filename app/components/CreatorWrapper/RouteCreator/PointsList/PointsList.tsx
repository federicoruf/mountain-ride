'use client'

import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useShallow } from 'zustand/shallow'
import styles from './PointsList.module.css'
import { haversineKm } from '@/core/domain/route/geo'

export default function PointsList() {
  const {
    points,
    removePoint,
    replaceStart,
    isEditingStart,
    setEditingStart,
    focusPoint,
    highlightPoint,
  } = useRouteCreatorStore(
    useShallow((state) => ({
      points: state.points,
      removePoint: state.removePoint,
      replaceStart: state.replaceStart,
      isEditingStart: state.isEditingStart,
      setEditingStart: state.setEditingStart,
      focusPoint: state.focusPoint,
      highlightPoint: state.highlightPoint,
    })),
  )

  if (points.length === 0) return null

  const getLabel = (i: number) => {
    if (i === 0) {
      return 'A'
    }
    if (i === points.length - 1) {
      return 'B'
    }
    return String(i).padStart(2, '0')
  }

  const getDist = (i: number) => {
    if (i === 0) {
      return 'inicio'
    }
    if (i === points.length - 1) {
      return 'fin'
    }
    const d = haversineKm(points[i - 1], points[i])
    return `+${d.toFixed(1)} km`
  }

  const handleReplaceStart = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newStart = { lat: pos.coords.latitude, lng: pos.coords.longitude, ele: 0 }
        replaceStart(newStart)
      },
      () => alert('No se pudo obtener la ubicación actual'),
      { enableHighAccuracy: true },
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>puntos de ruta</div>
      {points.map((p, i) => (
        <div
          key={i}
          className={styles.row}
          onClick={() => focusPoint(i)}
          onMouseEnter={() => highlightPoint(i)}
          onMouseLeave={() => highlightPoint(null)}
        >
          <span
            className={`${styles.idx} ${i === 0 || i === points.length - 1 ? styles.idxAccent : ''}`}
          >
            {getLabel(i)}
          </span>
          <span className={styles.coords}>
            {p.lat.toFixed(4)}° N, {p.lng.toFixed(4)}° E
          </span>
          <span className={styles.dist}>{getDist(i)}</span>
          <div className={styles.actions}>
            {i === 0 && (
              <>
                <button
                  className={styles.editBtn}
                  onClick={handleReplaceStart}
                  title="Usar mi ubicación"
                >
                  ⊕
                </button>
                <button
                  className={isEditingStart ? styles.editBtnActive : styles.editBtn}
                  onClick={() => setEditingStart(!isEditingStart)}
                  title="Editar punto de inicio"
                >
                  ✎
                </button>
              </>
            )}
            <button className={styles.del} onClick={() => removePoint(i)}>
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

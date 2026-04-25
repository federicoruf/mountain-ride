'use client'

import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useShallow } from 'zustand/shallow'
import styles from './Toolbar.module.css'

export default function Toolbar() {
  const { points, undo, clear, exportGPX } = useRouteCreatorStore(
    useShallow((state) => ({
      points: state.points,
      undo: state.undo,
      clear: state.clear,
      exportGPX: state.exportGPX,
    })),
  )

  return (
    <div className={styles.toolbar}>
      <div className={styles.left}>
        <button className={styles.toolBtn} onClick={undo} disabled={points.length === 0}>
          ↺ deshacer
        </button>
        <button className={styles.toolBtn} onClick={clear} disabled={points.length === 0}>
          limpiar
        </button>
      </div>
      <div className={styles.right}>
        <button className={styles.exportBtn} onClick={exportGPX} disabled={points.length < 2}>
          exportar .gpx
        </button>
      </div>
    </div>
  )
}

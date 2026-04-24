'use client'

import { useRouteCreator } from '../RouteCreator.context'
import styles from './Toolbar.module.css'

export default function Toolbar() {
  const { points, undo, clear, exportGPX } = useRouteCreator()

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

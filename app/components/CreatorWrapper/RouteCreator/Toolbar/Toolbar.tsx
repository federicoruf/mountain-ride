'use client'

import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useSharedRouteStore } from '@/app/store/useSharedRoute.store'
import { useShallow } from 'zustand/shallow'
import styles from './Toolbar.module.css'
import { useRouter } from 'next/navigation'

export default function Toolbar() {
  const setPendingRoute = useSharedRouteStore((state) => state.setPendingRoute)
  const { points, routedPoints, isLoadingRoute, undo, clear, exportGPX } = useRouteCreatorStore(
    useShallow((state) => ({
      points: state.points,
      routedPoints: state.routedPoints,
      undo: state.undo,
      clear: state.clear,
      exportGPX: state.exportGPX,
      isLoadingRoute: state.isLoadingRoute,
    })),
  )

  const router = useRouter()

  const handleNavigate = () => {
    if (routedPoints.length < 2) return
    setPendingRoute(routedPoints)
    console.log("🚀 ~ handleNavigate ~ routedPoints:", routedPoints)
    router.push('/')
  }

  if (isLoadingRoute) {
    return <span className={styles.loading}>calculando ruta...</span>
  }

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
        <button
          className={styles.btnPrimary}
          onClick={handleNavigate}
          disabled={routedPoints.length < 2 || isLoadingRoute}
        >
          navegar →
        </button>
      </div>
    </div>
  )
}

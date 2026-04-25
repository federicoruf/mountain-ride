'use client'

import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useShallow } from 'zustand/shallow'
import styles from './WaypointMenu.module.css'

export default function WaypointMenu() {
  const { pendingPoint, confirmPendingPoint, cancelPendingPoint } = useRouteCreatorStore(
    useShallow((state) => ({
      pendingPoint: state.pendingPoint,
      confirmPendingPoint: state.confirmPendingPoint,
      cancelPendingPoint: state.cancelPendingPoint,
    })),
  )

  if (!pendingPoint) return null

  return (
    <div className={styles.overlay}>
      <div className={styles.menu}>
        <p className={styles.title}>añadir punto como...</p>
        <div className={styles.options}>
          <button className={styles.optionBtn} onClick={() => confirmPendingPoint('waypoint')}>
            <span className={styles.optionIcon}>◆</span>
            <div>
              <div className={styles.optionLabel}>punto de paso</div>
              <div className={styles.optionSub}>se inserta en la posición más cercana</div>
            </div>
          </button>
          <button className={styles.optionBtn} onClick={() => confirmPendingPoint('destination')}>
            <span className={styles.optionIcon}>●</span>
            <div>
              <div className={styles.optionLabel}>nuevo destino</div>
              <div className={styles.optionSub}>reemplaza el punto final actual</div>
            </div>
          </button>
        </div>
        <button className={styles.cancelBtn} onClick={cancelPendingPoint}>
          cancelar
        </button>
      </div>
    </div>
  )
}

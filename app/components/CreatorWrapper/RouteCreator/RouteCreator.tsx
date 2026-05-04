'use client'

import Map from './Map/Map'
import Toolbar from './Toolbar/Toolbar'
import PointsList from './PointsList/PointsList'
import WaypointMenu from './WaypointMenu/WaypointMenu'
import styles from './RouteCreator.module.css'
import TopNav from '../../shared/TopNav/TopNav'
import { useRouteCreatorStore } from '@/app/store/useRouteCreator.store'
import { useShallow } from 'zustand/shallow'
import ElevationChart from '@/app/components/shared/ElevationChart/ElevationChart'

function RouteCreatorContent() {
  const { routedPoints, points, totalDistKm, isEditingStart, setHoverMarker } =
    useRouteCreatorStore(
      useShallow((state) => ({
        routedPoints: state.routedPoints,
        points: state.points,
        totalDistKm: state.totalDistKm,
        isEditingStart: state.isEditingStart,
        setHoverMarker: state.setHoverMarker,
      })),
    )

  return (
    <div className={styles.wrapper}>
      {isEditingStart && (
        <div className={styles.mapHint}>toca el mapa para mover el punto de inicio</div>
      )}
      <TopNav />

      <Toolbar />

      <div className={styles.mapWrap}>
        <Map />
        <WaypointMenu />
        {points.length < 2 && (
          <div className={styles.mapHint}>
            {points.length === 0
              ? 'haz clic para establecer el punto de inicio'
              : 'haz clic para establecer el destino'}
          </div>
        )}
      </div>

      <ElevationChart
        routePoints={routedPoints}
        totalDist={totalDistKm}
        onHoverPoint={setHoverMarker}
      />

      <div className={styles.statsRow}>
        <div className={styles.stat}>
          <div className={styles.statLabel}>puntos</div>
          <div className={styles.statValue}>{points.length}</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.statLabel}>distancia</div>
          <div>
            <span className={styles.statValue}>{totalDistKm.toFixed(1)}</span>
            <span className={styles.statUnit}>km</span>
          </div>
        </div>
        <div className={styles.stat}>
          <div className={styles.statLabel}>inicio</div>
          <div className={styles.statValue}>
            {points.length > 0 ? `${points[0].lat.toFixed(3)}° N` : '—'}
          </div>
        </div>
        <div className={styles.stat}>
          <div className={styles.statLabel}>destino</div>
          <div className={styles.statValue}>
            {points.length > 1 ? `${points[points.length - 1].lat.toFixed(3)}° N` : '—'}
          </div>
        </div>
      </div>

      <PointsList />
    </div>
  )
}

export default function RouteCreator() {
  return <RouteCreatorContent />
}

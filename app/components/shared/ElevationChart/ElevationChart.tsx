'use client'

import { useRef, useState, useCallback } from 'react'
import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'
import styles from './ElevationChart.module.css'

interface ElevationChartProps {
  routePoints: RoutePoint[]
  totalDist: number
  onHoverPoint?: (point: RoutePoint | null) => void
}

interface ChartStats {
  minEle: number
  maxEle: number
  gainM: number
  lossM: number
}

function calcStats(points: RoutePoint[]): ChartStats {
  if (points.length === 0) return { minEle: 0, maxEle: 0, gainM: 0, lossM: 0 }
  let minEle = points[0].ele
  let maxEle = points[0].ele
  let gainM = 0
  let lossM = 0
  for (let i = 1; i < points.length; i++) {
    const diff = points[i].ele - points[i - 1].ele
    if (diff > 0) gainM += diff
    else lossM += Math.abs(diff)
    if (points[i].ele < minEle) minEle = points[i].ele
    if (points[i].ele > maxEle) maxEle = points[i].ele
  }
  return { minEle, maxEle, gainM, lossM }
}

export default function ElevationChart({
  routePoints,
  totalDist,
  onHoverPoint,
}: ElevationChartProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const stats = calcStats(routePoints)
  const range = stats.maxEle - stats.minEle || 1
  const pad = range * 0.1
  const W = 600
  const H = 120

  const eleToY = useCallback(
    (ele: number) => H - 10 - ((ele - stats.minEle + pad) / (range + pad * 2)) * (H - 20),
    [stats.minEle, range, pad],
  )

  const idxToX = useCallback(
    (i: number) => (routePoints.length < 2 ? 0 : (i / (routePoints.length - 1)) * W),
    [routePoints.length],
  )

  const pathD = routePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${idxToX(i).toFixed(1)},${eleToY(p.ele).toFixed(1)}`)
    .join(' ')

  const areaD = routePoints.length > 0 ? `${pathD} L${W},${H} L0,${H} Z` : ''

  const getNearestIdx = useCallback(
    (clientX: number) => {
      if (!svgRef.current) return 0
      const rect = svgRef.current.getBoundingClientRect()
      const relX = (clientX - rect.left) / rect.width
      return Math.round(Math.max(0, Math.min(1, relX)) * (routePoints.length - 1))
    },
    [routePoints.length],
  )

  const handleMove = useCallback(
    (clientX: number) => {
      const idx = getNearestIdx(clientX)
      setHoverIdx(idx)
      onHoverPoint?.(routePoints[idx])
    },
    [getNearestIdx, routePoints, onHoverPoint],
  )

  const handleLeave = useCallback(() => {
    setHoverIdx(null)
    onHoverPoint?.(null)
  }, [onHoverPoint])

  if (routePoints.length < 2) return null

  const hoverPoint = hoverIdx !== null ? routePoints[hoverIdx] : null
  const hoverX = hoverIdx !== null ? idxToX(hoverIdx) : -100
  const hoverY = hoverPoint ? eleToY(hoverPoint.ele) : -100
  const hoverKm =
    hoverIdx !== null ? ((hoverIdx / (routePoints.length - 1)) * totalDist).toFixed(1) : null

  const ySteps = [
    stats.maxEle,
    stats.minEle + range * 0.66,
    stats.minEle + range * 0.33,
    stats.minEle,
  ]

  const xSteps = [0, 0.25, 0.5, 0.75, 1].map((t) => (t * totalDist).toFixed(1))

  return (
    <div className={styles.container}>
      <div className={styles.toggle} onClick={() => setIsOpen((o) => !o)}>
        <div className={styles.toggleLeft}>
          <span className={styles.toggleLabel}>perfil de elevación</span>
          <div className={styles.toggleStats}>
            <span className={styles.stat}>
              <span className={styles.statLabel}>↑</span>
              {Math.round(stats.gainM)}m
            </span>
            <span className={styles.stat}>
              <span className={styles.statLabel}>↓</span>
              {Math.round(stats.lossM)}m
            </span>
            <span className={styles.stat}>
              <span className={styles.statLabel}>max</span>
              {Math.round(stats.maxEle)}m
            </span>
            <span className={styles.stat}>
              <span className={styles.statLabel}>min</span>
              {Math.round(stats.minEle)}m
            </span>
          </div>
        </div>
        <span className={styles.arrow}>{isOpen ? '▲' : '▼'}</span>
      </div>

      {isOpen && (
        <div className={styles.panel}>
          <div className={styles.chartOuter}>
            <div className={styles.yLabels}>
              {ySteps.map((v, i) => (
                <span key={i}>{Math.round(v)}</span>
              ))}
            </div>
            <div className={styles.chartInner}>
              <svg
                ref={svgRef}
                className={styles.svg}
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                onMouseMove={(e) => handleMove(e.clientX)}
                onMouseLeave={handleLeave}
                onTouchMove={(e) => {
                  e.preventDefault()
                  handleMove(e.touches[0].clientX)
                }}
                onTouchEnd={handleLeave}
              >
                <defs>
                  <linearGradient id="eleGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D84315" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#D84315" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={areaD} fill="url(#eleGrad)" />
                <path
                  d={pathD}
                  fill="none"
                  stroke="#D84315"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {hoverIdx !== null && (
                  <>
                    <line
                      x1={hoverX}
                      y1={0}
                      x2={hoverX}
                      y2={H}
                      stroke="#e8e4dc"
                      strokeWidth="0.5"
                      strokeDasharray="3,2"
                    />
                    <circle
                      cx={hoverX}
                      cy={hoverY}
                      r="3.5"
                      fill="#D84315"
                      stroke="#e8e4dc"
                      strokeWidth="1.5"
                    />
                  </>
                )}
              </svg>

              {hoverPoint && hoverKm && (
                <div
                  className={styles.tooltip}
                  style={{
                    left: hoverX > W * 0.7 ? 'auto' : `${(hoverX / W) * 100}%`,
                    right: hoverX > W * 0.7 ? '0' : 'auto',
                    top: `${(hoverY / H) * 100}%`,
                  }}
                >
                  {Math.round(hoverPoint.ele)}m · {hoverKm}km
                </div>
              )}

              <div className={styles.xLabels}>
                {xSteps.map((v, i) => (
                  <span key={i}>{v}km</span>
                ))}
              </div>
            </div>
          </div>

          {hoverPoint && (
            <div className={styles.mapIndicator}>
              <div className={styles.mapDot} />
              <span className={styles.mapText}>marcador en el mapa</span>
              <span className={styles.mapCoords}>
                {hoverPoint.lat.toFixed(4)}° N, {hoverPoint.lng.toFixed(4)}° E
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

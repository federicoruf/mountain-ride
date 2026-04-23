'use client'

import React from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { useGPXViewer } from '../GPCViewer.context'
import styles from './ElevationProfile.module.css'

export default function ElevationProfile() {
  const { elevationData } = useGPXViewer()

  if (!elevationData || elevationData.length === 0) {
    return null
  }

  // Calculate some basic stats to adjust the Y-axis domain
  const minEle = Math.min(...elevationData.map((d) => d.elevation))
  const maxEle = Math.max(...elevationData.map((d) => d.elevation))
  const eleBuffer = Math.max(10, (maxEle - minEle) * 0.1)

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Perfil de Elevación</h3>
      <div className={styles.chartWrapper}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={elevationData}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorEle" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#d84315" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#d84315" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2e2d2b" />
            <XAxis
              dataKey="distance"
              tickFormatter={(val) => `${val}km`}
              stroke="#8a8680"
              fontSize={11}
              fontFamily="var(--font-barlow-condensed)"
              tickLine={false}
              axisLine={false}
              minTickGap={30}
            />
            <YAxis
              domain={[Math.max(0, Math.floor(minEle - eleBuffer)), Math.ceil(maxEle + eleBuffer)]}
              tickFormatter={(val) => `${val}m`}
              stroke="#8a8680"
              fontSize={11}
              fontFamily="var(--font-barlow-condensed)"
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#161719',
                borderColor: '#2e2d2b',
                fontFamily: 'var(--font-barlow)',
                fontSize: '13px',
                color: '#e8e4dc',
                borderRadius: '4px',
                padding: '8px 12px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.5)'
              }}
              itemStyle={{ color: '#d84315', fontWeight: 600 }}
              labelStyle={{ color: '#8a8680', marginBottom: '4px', fontSize: '12px' }}
              formatter={(value: number) => [`${value}m`, 'Elevación']}
              labelFormatter={(label: number) => `Distancia: ${label}km`}
            />
            <Area
              type="monotone"
              dataKey="elevation"
              stroke="#d84315"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorEle)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

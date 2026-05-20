import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import { useShallow } from 'zustand/shallow'
import { useRef, useState } from 'react'
import { startGPXSimulation } from '@/app/utils/gpsSimulator'

export default function SimulationButton() {
  const { routePoints, startGPS } = useGPXViewerStore(
    useShallow((state) => ({
      routePoints: state.routePoints,
      startGPS: state.startGPS,
    })),
  )

  const [simulating, setSimulating] = useState(false)

  const stopSimRef = useRef<(() => void) | null>(null)

  const toggleSimulation = () => {
    if (simulating) {
      stopSimRef.current?.()
      setSimulating(false)
    } else {
      stopSimRef.current = startGPXSimulation(routePoints)
      startGPS()
      setSimulating(true)
    }
  }

  console.log('vercel', process.env.NEXT_PUBLIC_VERCEL_ENV)
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === 'production' && routePoints.length > 0) {
    return null
  }
  return (
    <button
      onClick={toggleSimulation}
      style={{
        position: 'fixed',
        top: 60,
        right: 8,
        zIndex: 9999,
        background: simulating ? '#ff4444' : '#00cc66',
        color: '#fff',
        border: 'none',
        borderRadius: 6,
        padding: '6px 12px',
        fontSize: 12,
        cursor: 'pointer',
      }}
    >
      {simulating ? '⏹ Stop sim' : '▶ Simular GPX'}
    </button>
  )
}

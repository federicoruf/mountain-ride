'use client'

import { useEffect, useRef } from 'react'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import styles from './OffRouteAlert.module.css'

function playBeep() {
  try {
    const ctx = new AudioContext()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()

    oscillator.connect(gain)
    gain.connect(ctx.destination)

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(880, ctx.currentTime)

    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)

    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.8)

    oscillator.onended = () => ctx.close()
  } catch {
    console.warn('Web Audio API no disponible')
  }
}

export default function OffRouteAlert() {
  const isOffRoute = useGPXViewerStore((state) => state.isOffRoute)
  const prevIsOffRoute = useRef(false)

  useEffect(() => {
    // Just play sound when going from false to true
    if (isOffRoute && !prevIsOffRoute.current) {
      playBeep()
    }
    prevIsOffRoute.current = isOffRoute
  }, [isOffRoute])

  return (
    <>
      {isOffRoute && (
        <div className={styles.alert}>
          <span style={{ fontSize: 14 }}>⚠</span>
          <span className={styles.alertText}>fuera de ruta — más de 50m del track</span>
        </div>
      )}
    </>
  )
}

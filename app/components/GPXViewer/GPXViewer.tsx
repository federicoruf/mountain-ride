'use client'

import styles from './GPXViewer.module.css'
import { GPS_LABELS, GPS_COLORS } from '../../constants'
import { GPXViewerProvider, useGPXViewer } from './GPCViewer.context'

function GPXViewerContent() {
  const {
    mapRef,
    routePoints,
    totalDist,
    stats,
    isTracking,
    isOffRoute,
    gpsStatus,
    fileName,
    handleFile,
    startGPS,
    stopGPS,
    centerMap,
    reset,
  } = useGPXViewer()

  return (
    <div className={styles.wrapper}>

      {/* Header */}
      <div className={styles.topbar}>
        <span className={styles.wordmark}>
          GPX<span className={styles.wordmarkAccent}>/</span>GUIDE
        </span>
        <div className={styles.gpsPill}>
          <span className={styles.gpsDot} style={{ background: GPS_COLORS[gpsStatus] }} />
          {GPS_LABELS[gpsStatus]}
        </div>
      </div>

      {/* Dropzone */}
      <div
        className={styles.dropzone}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
        onClick={() => document.getElementById('gpx-input')?.click()}
      >
        <div className={styles.dropzoneLeft}>
          <div className={styles.dropzoneIcon}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8a8680" strokeWidth="1.5">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
          <div>
            <div className={styles.dropzoneLabel}>{fileName ?? 'cargar archivo .gpx'}</div>
            <div className={styles.dropzoneSub}>
              {fileName ? `${routePoints.length} pts · ${totalDist.toFixed(1)} km` : 'arrastra o haz clic para seleccionar'}
            </div>
          </div>
        </div>
        {fileName && <div className={styles.dropzoneAction}>cambiar</div>}
        <input id="gpx-input" type="file" accept=".gpx" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
      </div>

      {/* Mapa */}
      <div ref={mapRef} className={styles.mapContainer} />

      {/* Progreso */}
      <div className={styles.progressRow}>
        <span className={styles.progressLabel}>progreso</span>
        <div className={styles.progressTrack}>
          <div className={styles.progressFill} style={{ width: `${stats.progress}%` }} />
        </div>
        <span className={styles.progressPct}>{stats.progress.toFixed(0)}%</span>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        {[
          { label: 'altitud', value: stats.alt ?? '—', unit: 'm' },
          { label: 'velocidad', value: stats.speed ?? '—', unit: 'km/h' },
          { label: 'recorrido', value: stats.dist, unit: 'km' },
          { label: 'destino', value: stats.remain, unit: 'km' },
        ].map(s => (
          <div key={s.label} className={styles.statCard}>
            <div className={styles.statLabel}>{s.label}</div>
            <div>
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statUnit}>{s.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Alerta fuera de ruta */}
      {isOffRoute && (
        <div className={styles.alert}>
          <span style={{ fontSize: 14 }}>⚠</span>
          <span className={styles.alertText}>fuera de ruta — más de 50m del track</span>
        </div>
      )}

      {/* Controles */}
      <div className={styles.controls}>
        <button className={styles.btnPrimary} onClick={isTracking ? stopGPS : startGPS}>
          {isTracking ? 'detener GPS' : 'activar GPS'}
        </button>
        <button className={styles.btnSecondary} onClick={centerMap}>centrar</button>
        <button className={styles.btnSecondary} onClick={reset}>resetear</button>
      </div>

    </div>
  )
}

export default function GPXViewer() {
  return (
    <GPXViewerProvider>
      <GPXViewerContent />
    </GPXViewerProvider>
  )
}
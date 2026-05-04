import styles from './Dropzone.module.css'
import { useGPXViewerStore } from '@/app/store/useGPXViewer.store'
import { useShallow } from 'zustand/shallow'

export default function Dropzone() {
  const { handleFile, fileName, routePoints, totalDist } = useGPXViewerStore(
    useShallow((state) => ({
      handleFile: state.handleFile,
      fileName: state.fileName,
      routePoints: state.routePoints,
      totalDist: state.totalDist,
    })),
  )

  return (
    <div
      className={styles.dropzone}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const f = e.dataTransfer.files[0]
        if (f) handleFile(f)
      }}
      onClick={() => document.getElementById('gpx-input')?.click()}
    >
      <div className={styles.dropzoneLeft}>
        <div className={styles.dropzoneIcon}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#8a8680"
            strokeWidth="1.5"
          >
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>
        <div>
          <div className={styles.dropzoneLabel}>{fileName ?? 'cargar archivo .gpx'}</div>
          <div className={styles.dropzoneSub}>
            {fileName
              ? `${routePoints.length} pts · ${totalDist.toFixed(1)} km`
              : 'arrastra o haz clic para seleccionar'}
          </div>
        </div>
      </div>
      {fileName && <div className={styles.dropzoneAction}>cambiar</div>}
      <input
        id="gpx-input"
        type="file"
        accept=".gpx"
        style={{ display: 'none' }}
        data-testid="gpx-input-file"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
    </div>
  )
}

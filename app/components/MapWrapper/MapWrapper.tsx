'use client'

import dynamic from 'next/dynamic'
import styles from './MapWrapper.module.css'

// lazy load + csr
const GPXViewer = dynamic(() => import('@/app/components/MapWrapper/GPXViewer/GPXViewer'), {
  ssr: false,
  loading: () => (
    <div className={styles.loading}>
      Cargando mapa...
    </div>
     ),
})

export default GPXViewer
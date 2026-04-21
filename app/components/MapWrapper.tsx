'use client'

import dynamic from 'next/dynamic'

// lazy load + csr
const GPXViewer = dynamic(() => import('@/app/components/GPXViewer'), {
  ssr: false,
  loading: () => (
    <div style={{
      height: 420,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f5f5f5',
      borderRadius: 12,
      color: '#666',
      fontSize: 14
    }}>
      Cargando mapa...
    </div>
  ),
})

export default GPXViewer
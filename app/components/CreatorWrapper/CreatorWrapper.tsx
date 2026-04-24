'use client'

import dynamic from 'next/dynamic'
import styles from './CreatorWrapper.module.css'

const CreatorWrapper = dynamic(
  () => import('@/app/components/CreatorWrapper/RouteCreator/RouteCreator'),
  {
    ssr: false,
    loading: () => <div className={styles.loading}>Cargando mapa...</div>,
  },
)

export default CreatorWrapper

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { GpsStatus } from '@/core/domain/route/GpsStatus.vo'
import { GPS_COLORS, GPS_LABELS } from '@/app/constants'
import styles from './TopNav.module.css'

type TopNavProps = {
  gpsStatus?: GpsStatus
}

export default function TopNav({ gpsStatus }: TopNavProps) {
  //based on current path set the active page stiles
  const activePage = usePathname()
  return (
    <div className={styles.topbar}>
      <div className={styles.leftSection}>
        <span className={styles.wordmark}>
          GPX<span className={styles.accent}>/</span>GUIDE
        </span>
        {activePage === '/' && gpsStatus && (
          <div className={styles.gpsPill}>
            <span className={styles.gpsDot} style={{ background: GPS_COLORS[gpsStatus] }} />
            {GPS_LABELS[gpsStatus]}
          </div>
        )}
      </div>
      <div className={styles.navLinks}>
        <Link
          href="/"
          className={`${styles.navBtn} ${activePage === '/' ? styles.navBtnActive : ''}`}
        >
          navegar
        </Link>
        <Link
          href="/create"
          className={`${styles.navBtn} ${activePage === '/create' ? styles.navBtnActive : ''}`}
        >
          crear ruta
        </Link>
      </div>
    </div>
  )
}

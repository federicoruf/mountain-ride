export interface RoutePoint {
  lat: number
  lng: number
  ele: number
}

export interface Stats {
  alt: number | null
  speed: number | null
  dist: number
  remain: number
  progress: number
}

export type GpsStatus = 'inactive' | 'searching' | 'active' | 'error'

import { describe, it, expect } from 'vitest'
import { parseGPX } from './gpxParser'

const validGPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1">
  <trk>
    <trkseg>
      <trkpt lat="40.4168" lon="-3.7038">
        <ele>650</ele>
      </trkpt>
      <trkpt lat="41.3851" lon="2.1734">
        <ele>12</ele>
      </trkpt>
      <trkpt lat="41.6488" lon="-0.8891">
        <ele>200</ele>
      </trkpt>
    </trkseg>
  </trk>
</gpx>`

const gpxWithoutEle = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1">
  <trk>
    <trkseg>
      <trkpt lat="40.4168" lon="-3.7038"></trkpt>
      <trkpt lat="41.3851" lon="2.1734"></trkpt>
    </trkseg>
  </trk>
</gpx>`

const emptyGPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1">
  <trk><trkseg></trkseg></trk>
</gpx>`

describe('parseGPX', () => {
  it('correctly parses a valid GPX', () => {
    const points = parseGPX(validGPX)
    expect(points).toHaveLength(3)
  })

  it('correctly extracts lat and lng', () => {
    const points = parseGPX(validGPX)
    expect(points[0].lat).toBeCloseTo(40.4168, 4)
    expect(points[0].lng).toBeCloseTo(-3.7038, 4)
  })

  it('correctly extracts elevation', () => {
    const points = parseGPX(validGPX)
    expect(points[0].ele).toBe(650)
    expect(points[1].ele).toBe(12)
  })

  it('returns ele 0 when there is no ele tag', () => {
    const points = parseGPX(gpxWithoutEle)
    expect(points[0].ele).toBe(0)
  })

  it('returns empty array if there are no trkpt tags', () => {
    const points = parseGPX(emptyGPX)
    expect(points).toHaveLength(0)
  })

  it('returns empty array with empty string', () => {
    const points = parseGPX('')
    expect(points).toHaveLength(0)
  })
})

export const topologyViewBox = { width: 1000, height: 480 }
const padding = 52

type Coordinates = readonly [number, number]
export type CanvasPoint = { x: number; y: number }

export function projectTopology(
  paths: readonly Coordinates[][],
): CanvasPoint[][] {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLng = Infinity
  let maxLng = -Infinity
  for (const path of paths) {
    for (const [lat, lng] of path) {
      minLat = Math.min(minLat, lat)
      maxLat = Math.max(maxLat, lat)
      minLng = Math.min(minLng, lng)
      maxLng = Math.max(maxLng, lng)
    }
  }
  if (minLat === Infinity) return paths.map(() => [])

  const { width, height } = topologyViewBox
  const midLat = (minLat + maxLat) / 2
  const midLng = (minLng + maxLng) / 2
  // Degrees of longitude cover less distance farther from the equator.
  const longitudeFactor = Math.cos((midLat * Math.PI) / 180)
  const spread = (maxLng - minLng) * longitudeFactor
  const rise = maxLat - minLat
  const scale = Math.min(
    (width - 2 * padding) / spread,
    (height - 2 * padding) / rise,
  )
  const fittedScale = Number.isFinite(scale) ? scale : 1
  return paths.map((path) =>
    path.map(([lat, lng]) => ({
      x: width / 2 + (lng - midLng) * longitudeFactor * fittedScale,
      y: height / 2 - (lat - midLat) * fittedScale,
    })),
  )
}

export function routeMidpoint(points: CanvasPoint[]): CanvasPoint {
  const lengths = points.slice(1).map((point, index) => {
    const previous = points[index]
    return Math.hypot(point.x - previous.x, point.y - previous.y)
  })
  let remaining = lengths.reduce((total, length) => total + length, 0) / 2
  for (const [index, length] of lengths.entries()) {
    if (length > 0 && remaining <= length) {
      const from = points[index]
      const to = points[index + 1]
      const fraction = remaining / length
      return {
        x: from.x + (to.x - from.x) * fraction,
        y: from.y + (to.y - from.y) * fraction,
      }
    }
    remaining -= length
  }
  return points[0]
}

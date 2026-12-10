import type { TrafficPosition } from './hooks/useTrafficForecast'

export interface SelectedTrafficNode {
  nodeId: string
  position: TrafficPosition
}

const radians = Math.PI / 180
const earthRadiusMeters = 6_371_000
const longitudeDelta = (degrees: number) => ((degrees + 540) % 360) - 180

function distanceMeters([lat, lng]: TrafficPosition, [otherLat, otherLng]: TrafficPosition) {
  const a = Math.sin((otherLat - lat) * radians / 2) ** 2
    + Math.cos(lat * radians) * Math.cos(otherLat * radians)
    * Math.sin(longitudeDelta(otherLng - lng) * radians / 2) ** 2
  return 2 * earthRadiusMeters * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))))
}

export function nearestTrafficNode(
  position: TrafficPosition,
  routes: readonly { nodeId: string; polyline: readonly TrafficPosition[] }[],
  maxDistanceMeters = 2000,
): SelectedTrafficNode | null {
  const [lat, lng] = position
  const longitudeScale = Math.cos(lat * radians)
  let nearest: SelectedTrafficNode | null = null
  let shortest = maxDistanceMeters
  for (const { nodeId, polyline } of routes) {
    for (let index = 1; index < polyline.length; index += 1) {
      // Project locally to find the closest point on the road, then compare with Haversine in meters.
      const [startLat, startLng] = polyline[index - 1]
      const [endLat, endLng] = polyline[index]
      const startX = longitudeDelta(startLng - lng) * longitudeScale
      const startY = startLat - lat
      const dx = longitudeDelta(endLng - startLng) * longitudeScale
      const dy = endLat - startLat
      const lengthSquared = dx * dx + dy * dy
      const fraction = lengthSquared > 0
        ? Math.max(0, Math.min(1, -(startX * dx + startY * dy) / lengthSquared))
        : 0
      const candidate: TrafficPosition = [
        startLat + fraction * dy,
        longitudeDelta(startLng + fraction * longitudeDelta(endLng - startLng)),
      ]
      const distance = distanceMeters(position, candidate)
      if (distance <= shortest) {
        nearest = { nodeId, position: candidate }
        shortest = distance
      }
    }
  }
  return nearest
}

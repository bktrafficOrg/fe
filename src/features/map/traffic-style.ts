import type { TrafficLevel } from './hooks/useTrafficForecast'

export const trafficColors = {
  free_flow: '#008b7d',
  slow: '#e2bd45',
  congested: '#d67c33',
  jam: '#8c294e',
  no_data: '#828991',
} satisfies Record<TrafficLevel, string>

export function trafficLineStyle(
  level: TrafficLevel,
  stale: boolean,
  disputed: boolean,
) {
  return {
    color: trafficColors[level],
    weight: level === 'jam' ? 9 : 5,
    opacity: stale ? 0.45 : 0.95,
    dashArray: disputed ? '10 7' : undefined,
  }
}

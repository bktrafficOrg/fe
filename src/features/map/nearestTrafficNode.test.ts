import { describe, expect, it } from 'vitest'
import type { TrafficPosition } from './hooks/useTrafficForecast'
import { nearestTrafficNode } from './nearestTrafficNode'

const origin: TrafficPosition = [10.77, 106.7]
const route = (nodeId: string, ...polyline: TrafficPosition[]) => ({ nodeId, polyline })

describe('nearestTrafficNode', () => {
  it('finds a route passing within the radius even when its endpoints are outside', () => {
    const nearby = nearestTrafficNode(origin, [route('crossing', [10.771, 106.67], [10.771, 106.73])])
    expect(nearby?.nodeId).toBe('crossing')
    expect(nearby?.position[0]).toBeCloseTo(10.771, 5)
    expect(nearby?.position[1]).toBeCloseTo(106.7, 5)
  })

  it('selects the closest of multiple routes', () => {
    expect(nearestTrafficNode(origin, [
      route('close', [10.774, 106.699], [10.774, 106.701]),
      route('farther', [10.781, 106.699], [10.781, 106.701]),
    ])?.nodeId).toBe('close')
  })

  it('returns null when no route is within 2 km or there are no routes', () => {
    expect(nearestTrafficNode(origin, [route('far', [10.789, 106.699], [10.789, 106.701])])).toBeNull()
    expect(nearestTrafficNode(origin, [])).toBeNull()
  })

  it('interprets tuples as latitude then longitude, with the right longitude scale', () => {
    const from: TrafficPosition = [60, 10]
    const candidates = [
      route('longitude', [59.999, 10.02], [60.001, 10.02]),
      route('latitude', [60.015, 9.999], [60.015, 10.001]),
    ]
    expect(nearestTrafficNode(from, candidates)?.nodeId).toBe('longitude')
    expect(nearestTrafficNode(from, candidates, 1000)).toBeNull()
  })
})

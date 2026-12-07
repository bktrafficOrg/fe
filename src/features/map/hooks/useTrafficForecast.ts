import { useEffect, useState } from 'react'
import { publicApi } from '../../../services/http'

export type TrafficPosition = [lat: number, lng: number]
export type TrafficLevel =
  'free_flow' | 'slow' | 'congested' | 'jam' | 'no_data'

export interface TrafficForecastRow {
  nodeId: string
  nodeName?: string
  polyline: TrafficPosition[] | null
  speedRatio: number | null
  speedKmh: number | null
  level: TrafficLevel
  confidence: number | null
  agentCount: number
  spread: number | null
  disputed: boolean
  horizonMinutes: number | null
  stale: boolean
  generatedAt: string | null
}

export interface TrafficForecast {
  resolvedTimestamp: string
  thresholds: Record<'free_flow' | 'slow' | 'congested', number>
  data: TrafficForecastRow[]
}

export function useTrafficForecast(targetTimeMs: number) {
  const [result, setResult] = useState<{
    targetTimeMs: number
    forecast?: TrafficForecast
  }>()

  useEffect(() => {
    const request = new AbortController()
    void publicApi<TrafficForecast>('/map/forecast', {
      params: { timestamp: targetTimeMs },
      signal: request.signal,
    }).then(
      (forecast) => {
        if (!request.signal.aborted) setResult({ targetTimeMs, forecast })
      },
      () => {
        if (!request.signal.aborted) setResult({ targetTimeMs })
      },
    )
    return () => request.abort()
  }, [targetTimeMs])

  const current = result?.targetTimeMs === targetTimeMs ? result : undefined
  return {
    forecast: current?.forecast,
    loading: current === undefined,
    error: current !== undefined && !current.forecast,
  }
}

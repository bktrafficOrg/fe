import { useEffect, useState } from 'react'
import { publicApi } from '../../../services/http'

export type TrafficPosition = [lat: number, lng: number]

export interface TrafficForecast {
  resolvedTimestamp: string
  data: {
    nodeId: string
    averageSpeed: number
    polyline: TrafficPosition[] | null
  }[]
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

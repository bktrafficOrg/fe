import { useEffect, useState } from 'react'
import { publicApi } from '../../../services/http'
import { defaultModelId, forecastBucketMs, observedBucketStart, trafficRequest } from '../forecastHorizons'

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
  bucketStart?: string | null
}

export interface TrafficForecast {
  resolvedTimestamp: string
  thresholds: Record<'free_flow' | 'slow' | 'congested', number>
  data: TrafficForecastRow[]
}

export function useTrafficForecast(targetTimeMs: number, observed: boolean, modelId = defaultModelId) {
  const [now, setNow] = useState(Date.now)
  const bucket = observedBucketStart(now, modelId)
  const requestKey = `${modelId}:${observed ? 'now' : 'forecast'}:${observed ? bucket : targetTimeMs}`
  const [result, setResult] = useState<{
    requestKey: string
    forecast?: TrafficForecast
  }>()

  useEffect(() => {
    const request = new AbortController()
    let inFlight = false

    function refresh() {
      if (inFlight) return
      inFlight = true
      const requestSpec = trafficRequest(observed, targetTimeMs, modelId)
      void publicApi<TrafficForecast>(requestSpec.endpoint, {
        params: requestSpec.params,
        signal: request.signal,
      }).then(
        (forecast) => {
          if (!request.signal.aborted) setResult({ requestKey, forecast })
        },
        () => {
          if (!request.signal.aborted) setResult({ requestKey })
        },
      ).finally(() => { inFlight = false })
    }

    refresh()

    if (!observed) return () => request.abort()

    const syncObservedBucket = () => {
      setNow(Date.now())
    }
    const bucketMs = forecastBucketMs(modelId)
    const remainingUntilBucket = bucketMs - (Date.now() % bucketMs)
    const bucketTimer = window.setTimeout(syncObservedBucket, remainingUntilBucket)
    const interval = window.setInterval(() => {
      syncObservedBucket()
      refresh()
    }, 30_000)

    return () => {
      window.clearTimeout(bucketTimer)
      window.clearInterval(interval)
      request.abort()
    }
  }, [observed, requestKey, targetTimeMs, modelId])

  const current = result?.requestKey === requestKey ? result : undefined
  return {
    forecast: current?.forecast,
    loading: current === undefined,
    error: current !== undefined && !current.forecast,
  }
}

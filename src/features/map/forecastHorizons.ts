const bucketMs = 15 * 60_000

export const forecastHorizons = [15, 30, 60, 90] as const
export const timeHorizonOptions = [0, ...forecastHorizons] as const

export function observedBucketStart(now: number) {
  return Math.floor(now / bucketMs) * bucketMs
}

export function forecastTargetTime(now: number, minutes: number) {
  // Edge Agent labels forecasts relative to the latest 15-minute bucket boundary.
  return minutes === 0
    ? observedBucketStart(now)
    : observedBucketStart(now) + minutes * 60_000
}

export function trafficRequest(observed: boolean, targetTimeMs: number) {
  return observed
    ? { endpoint: '/map/now' as const, params: undefined }
    : { endpoint: '/map/forecast' as const, params: { timestamp: targetTimeMs } }
}

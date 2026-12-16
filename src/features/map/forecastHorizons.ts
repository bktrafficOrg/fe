import type { AgentModelId } from '../agents/types'

export const defaultModelId: AgentModelId = 'gcn-lstm-v2'
export const forecastHorizons = [15, 30, 60, 90] as const
export const timeHorizonOptions = [0, ...forecastHorizons] as const

export function horizonsForModel(modelId: AgentModelId): readonly number[] {
  return modelId === 'lstm-v1' ? [5, 15, 30, 60] : forecastHorizons
}

export function forecastBucketMs(modelId: AgentModelId) {
  return (modelId === 'lstm-v1' ? 5 : 15) * 60_000
}

export function observedBucketStart(now: number, modelId = defaultModelId) {
  const size = forecastBucketMs(modelId)
  return Math.floor(now / size) * size
}

export function forecastTargetTime(now: number, minutes: number, modelId = defaultModelId) {
  // V1's +5 follows the current clock. Longer horizons use the last finalized input.
  const origin = modelId === 'lstm-v1' && minutes > 5 ? now - 60_000 : now
  return observedBucketStart(origin, modelId) + minutes * 60_000
}

export function trafficRequest(observed: boolean, targetTimeMs: number, modelId = defaultModelId) {
  return observed
    ? { endpoint: '/map/now' as const, params: { modelId } }
    : { endpoint: '/map/forecast' as const, params: { modelId, timestamp: targetTimeMs } }
}

import type { AgentModelId } from '../features/agents/types'
import type { ImageComponent } from '../hooks/useImageVersions'

export const trafficModelLabels: Record<AgentModelId, string> = {
  'lstm-v1': 'LSTM V1',
  'gcn-lstm-v2': 'GCN–LSTM V2',
}

export function modelIdForFLSchema(schemaVersion?: string): AgentModelId | undefined {
  if (schemaVersion === 'lstm-v1') return 'lstm-v1'
  if (schemaVersion === 'v1') return 'gcn-lstm-v2'
}

export function flSchemaLabel(schemaVersion: string): string {
  const modelId = modelIdForFLSchema(schemaVersion)
  return modelId ? trafficModelLabels[modelId] : schemaVersion
}

export function imageTagMatchesModel(tag: string, modelId: AgentModelId, component: ImageComponent): boolean {
  const isV1 = tag === 'v1' || tag.startsWith('v1-')
  if (modelId === 'lstm-v1') return isV1
  // Older Edge Agent releases used tags without a model prefix.
  if (component === 'agent') return !isV1
  return tag === 'latest' || tag === 'v2' || tag.startsWith('v2-')
}

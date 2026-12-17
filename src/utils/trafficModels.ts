import type { AgentModelId } from '../features/agents/types'

export const trafficModelLabels: Record<AgentModelId, string> = {
  'lstm-v1': 'LSTM V1',
  'gcn-lstm-v2': 'GCN–LSTM V2',
}

const imageTagPatterns: Record<AgentModelId, RegExp> = {
  'lstm-v1': /^v1([.-]|$)/,
  'gcn-lstm-v2': /^(?:v2([.-]|$)|latest$)/,
}

export function modelIdForFLSchema(schemaVersion?: string): AgentModelId | undefined {
  if (schemaVersion === 'lstm-v1') return 'lstm-v1'
  if (schemaVersion === 'v1') return 'gcn-lstm-v2'
}

export function flSchemaLabel(schemaVersion: string): string {
  const modelId = modelIdForFLSchema(schemaVersion)
  return modelId ? trafficModelLabels[modelId] : schemaVersion
}

export function imageTagMatchesModel(tag: string, modelId: AgentModelId): boolean {
  return imageTagPatterns[modelId].test(tag)
}

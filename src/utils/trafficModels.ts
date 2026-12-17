import type { AgentModelId } from '../features/agents/types'

export const trafficModelLabels: Record<AgentModelId, string> = {
  'lstm-v1': 'LSTM V1',
  'gcn-lstm-v2': 'GCN–LSTM V2',
}

const imageTagPatterns: Record<AgentModelId, RegExp> = {
  'lstm-v1': /^v1([.-]|$)/,
  'gcn-lstm-v2': /^(?:v2([.-]|$)|latest$)/,
}

const cleanImageVersion = /^v\d+(\.\d+){0,2}(-[a-zA-Z0-9.]+)?$/
const majorImageVersion = /^v\d+$/
const versionOrder = new Intl.Collator('en', { numeric: true })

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

export function deploymentImageVersions<T extends { tag: string; publishedAt: string | null }>(
  catalog: readonly T[],
  modelId: AgentModelId,
) {
  const matching = catalog.filter(({ tag }) => imageTagMatchesModel(tag, modelId))
  const clean = matching.filter(({ tag }) => cleanImageVersion.test(tag) && !tag.includes('-sha-'))
  clean.sort((a, b) => {
    const majorOrder = Number(majorImageVersion.test(b.tag)) - Number(majorImageVersion.test(a.tag))
    if (majorOrder) return majorOrder

    const [aVersion, aSuffix] = a.tag.split('-')
    const [bVersion, bSuffix] = b.tag.split('-')
    const numericOrder = versionOrder.compare(bVersion, aVersion)
    if (numericOrder) return numericOrder

    const stableOrder = Number(!bSuffix) - Number(!aSuffix)
    const publishedOrder = (Date.parse(b.publishedAt ?? '') || 0) - (Date.parse(a.publishedAt ?? '') || 0)
    return stableOrder || publishedOrder || versionOrder.compare(b.tag, a.tag)
  })
  return {
    versions: clean.length ? clean : matching,
    defaultTag: clean.find(({ tag }) => tag === 'v1')?.tag ?? clean[0]?.tag ?? '',
  }
}

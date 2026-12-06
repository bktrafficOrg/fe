import type { DraftTopology } from '../types'

export function createAgentTopology(
  managedNodes: string[],
  connections: DraftTopology['connections'],
) {
  const nodeIndexes = new Map(managedNodes.map((nodeId, index) => [nodeId, index]))
  const sources: number[] = []
  const targets: number[] = []

  for (const { source, target } of connections) {
    const sourceIndex = nodeIndexes.get(source)
    const targetIndex = nodeIndexes.get(target)
    if (sourceIndex === undefined || targetIndex === undefined) continue
    sources.push(sourceIndex)
    targets.push(targetIndex)
  }

  return {
    nodes: Object.fromEntries(managedNodes.entries()),
    edge_index: [sources, targets],
  }
}

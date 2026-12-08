import type {
  Agent,
  DraftTopology,
  StoredAgentTopology,
  TopologyNode,
} from '../types'

export function hasAgentConnected(agent: Agent) {
  return Boolean(agent.controlPlaneConnectedAt || agent.health?.lastSubmissionAt)
}

export function needsAgentSetup(agent: Agent) {
  if (agent.setupCompleted || hasAgentConnected(agent)) return false
  return (
    agent.status === 'DRAFT' ||
    agent.status === 'ONLINE' ||
    agent.status === 'OFFLINE'
  )
}

export function createAgentTopology(
  managedNodes: string[],
  connections: DraftTopology['connections'],
  names: ReadonlyMap<string, string> = new Map(),
) {
  const nodeIndexes = new Map(
    managedNodes.map((nodeId, index) => [nodeId, index]),
  )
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
    nodes: Object.fromEntries(
      managedNodes.map((id, index) => [
        index,
        { id, name: names.get(id) ?? '' },
      ]),
    ),
    edge_index: [sources, targets] as [number[], number[]],
  }
}

export function normalizeAgentTopology(
  topology: StoredAgentTopology,
  names: ReadonlyMap<string, string> = new Map(),
) {
  const nodes = Object.entries(topology.nodes).map(
    ([index, node]): [string, TopologyNode] => [
      index,
      typeof node === 'string'
        ? { id: node, name: names.get(node) ?? '' }
        : { id: node.id, name: node.name || names.get(node.id) || '' },
    ],
  )
  return { nodes: Object.fromEntries(nodes), edge_index: topology.edge_index }
}

export function downloadAgentTopology(topology: StoredAgentTopology) {
  const href = URL.createObjectURL(
    new Blob(
      [JSON.stringify(normalizeAgentTopology(topology), null, 2) + '\n'],
      {
        type: 'application/json',
      },
    ),
  )
  const link = document.createElement('a')
  link.href = href
  link.download = 'topology.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(href), 1000)
}

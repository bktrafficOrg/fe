export type AgentStatus = 'DRAFT' | 'ONLINE' | 'OFFLINE' | 'PAUSED' | 'REVOKED'
export type NamedRoute = {
  path: [number, number][]
  nodeName: string
  freeFlowSpeed?: number
}
export type DraftTopology = {
  nodes: {
    nodeId: string
    id: string
    name: string
    matched?: boolean
    coordinates?: [number, number][]
  }[]
  connections: { source: string; target: string }[]
}
export type AgentHealth = {
  status:
    | 'HEALTHY'
    | 'DEGRADED'
    | 'DISCONNECTED'
    | 'WAITING'
    | 'INACTIVE'
    | 'UNCONFIGURED'
  lastSubmissionAt: string | null
  nodes?: {
    nodeId: string
    status: 'HEALTHY' | 'NO_SIGNAL' | 'WAITING' | 'INACTIVE'
    lastSubmissionAt: string | null
  }[]
}
export type Agent = {
  agentId: string
  ownerId: string | null
  name?: string
  description?: string
  status: AgentStatus
  nodeCount: number
  health: AgentHealth
}
export type RoadNode = {
  _id: string
  nodeName?: string
  h3Cells: string[]
  coordinates?: [number, number][]
  freeFlowSpeed?: number | null
  freeFlowVersion?: number
  freeFlowNeedsReview?: boolean
}
export type AgentTopology = {
  agentId: string
  managedNodes: string[]
  nodes: RoadNode[]
  connections?: { source: string; target: string }[]
  nodeAliases?: { id: string; nodeId: string; name: string }[]
}
export type AgentCredentials = { agentId: string; apiKey: string }
export type AgentStats = {
  maxAgentsAllowed: number | null
  totalAgents: number
  enabledAgents: number
  quotaUsed: number
  managedNodes: number
}

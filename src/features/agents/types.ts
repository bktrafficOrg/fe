export type AgentStatus = 'DRAFT' | 'ONLINE' | 'OFFLINE' | 'PAUSED' | 'REVOKED'
export type AgentFlMode = 'PUBLIC' | 'PRIVATE'
export type AgentModelId = 'lstm-v1' | 'gcn-lstm-v2'
export type AgentSignalStatus =
  | 'CONNECTED'
  | 'DISCONNECTED'
  | 'WAITING'
  | 'INACTIVE'
  | 'UNCONFIGURED'
export type TopologyNode = { id: string; name: string }
export type StoredAgentTopology = {
  nodes: Record<string, string | TopologyNode>
  edge_index: [number[], number[]]
}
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
  topology?: StoredAgentTopology
}
export type AgentHealth = {
  status:
    | 'HEALTHY'
    | 'DEGRADED'
    | 'DISCONNECTED'
    | 'WAITING'
    | 'INACTIVE'
    | 'UNCONFIGURED'
    | 'NOT_SHARED'
  lastSubmissionAt: string | null
  nodes?: {
    nodeId: string
    status: 'HEALTHY' | 'NO_SIGNAL' | 'WAITING' | 'INACTIVE' | 'NOT_SHARED'
    lastSubmissionAt: string | null
  }[]
}
export type AgentTrainingMetrics = {
  roundId: number
  schemaVersion: string
  timestamp: string
  trainLoss: number
  baselineLoss?: number
  valLoss?: number
  mae?: number
  rmse?: number
}
export type LocalTrainingMetrics = {
  trainedAt: string
  baseModelVersion: string
} & (
  | { status: 'skipped'; epochs: 0; samplesCount: 0 }
  | {
      status: 'completed'
      epochs: number
      samplesCount: number
      trainLoss: number
      valLoss?: number
      mae: number
      rmse: number
    }
)

export type LocalTrainingSettings = {
  enforceMinBuckets: boolean
  minTrainingBuckets: number
}

export type Agent = {
  agentId: string
  ownerId: string | null
  name?: string
  description?: string
  status: AgentStatus
  flMode?: AgentFlMode
  modelId?: AgentModelId
  shareNodeData?: boolean
  localTrainingEpochs?: number
  localTrainingCron?: string
  autoLocalTrainEnabled?: boolean
  localTraining?: LocalTrainingSettings
  setupCompleted?: boolean
  controlPlaneConnectedAt?: string | null
  schemaVersion: string
  flSchemaVersion?: string
  signalStatus?: AgentSignalStatus
  lastSeenAt?: string | null
  nodeCount: number
  latestTrainingMetrics?: AgentTrainingMetrics | null
  latestFederatedTraining?: AgentTrainingMetrics | null
  latestLocalTraining?: LocalTrainingMetrics | null
  localTrainingHistory?: LocalTrainingMetrics[]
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
  topology?: StoredAgentTopology
}
export type AgentCredentials = { agentId: string; apiKey: string }
export type AgentStats = {
  agentQuota: number | null
  totalAgents: number
  enabledAgents: number
  quotaUsed: number
  managedNodes: number
}

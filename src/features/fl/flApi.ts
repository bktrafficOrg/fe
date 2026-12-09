import { api, apiResponse, cursor, type Page } from '../../services/http'
import type { Agent } from '../agents/types'

export const flApiPath = '/admin/fl-servers'
export const flPagePath = '/console/admin/fl-servers'
export const flPollMs = 12_000
export const flStatusPath = '/fl/status'

export type FLStatus = { schemaVersions: string[] }

export type AccessPolicy = 'ACCEPT_ALL' | 'WHITELIST'
export type FLConnectionSettings = {
  grpcAddr: string | null
  accessPolicy: AccessPolicy
  whitelistedAgentIds: string[]
}
export type FLServerDetail = FLConnectionSettings & { serverId: string; name: string }

export type FLServer = {
  serverId: string
  name: string
  schemaVersion: string
  status: 'ONLINE' | 'OFFLINE'
  training_enabled: boolean
  configVersion: number
  appliedConfigVersion: number
  lastHeartbeat: string | null
  currentRoundStatus: string | null
  currentRoundId: string | null
  currentModelVersion: string | null
  validClientsCount: number
}

export type QualityMode = 'ABSOLUTE' | 'RATIO' | 'BOTH' | 'DISABLED'
export const admissionModes = ['ACCEPT_ALL', 'MANUAL'] as const
export type AdmissionMode = (typeof admissionModes)[number]

export type FLSettings = {
  round: {
    min_clients: number
    max_clients: number
    round_timeout_sec: number
    schedule_cron: string
    schedule_timezone: string
  }
  local_training_cron?: string
  local_training_epochs?: number
  fedprox: {
    proximal_mu: number
    learning_rate: number
    local_epochs: number
    batch_size: number
  }
  quality_gate: {
    mode: QualityMode
    max_abs_loss?: number
    max_loss_ratio_vs_baseline?: number
  }
}

export type FLSnapshot = FLSettings & {
  training_enabled: boolean
  configVersion: number
  admissionMode?: AdmissionMode
}
export type FLConfig = FLSnapshot & { serverId: string }
export type ConfigResponse = { config: FLConfig; etag: string }

export type FLAudit = {
  timestamp: string
  changedBy: string
  oldValues: FLSnapshot
  newValues: FLSnapshot
}
export type FLRound = {
  timestamp: string
  roundId: string | null
  roundStatus: string
  validClientsCount: number
  modelVersion: string
  appliedConfigVersion: number
}

export function serverApiPath(id: string) {
  return `${flApiPath}/${encodeURIComponent(id)}`
}

export const patchFLConnection = (id: string, settings: FLConnectionSettings) =>
  api<FLServerDetail>(`${serverApiPath(id)}/connection`, 'PATCH', settings)

export async function listAgents(signal: AbortSignal) {
  const agents: Agent[] = []
  let after: string | null = null
  do {
    const page: Page & { agents: Agent[] } = await api(
      cursor('/agents', after),
      'GET',
      undefined,
      { signal },
    )
    agents.push(...page.agents)
    after = page.nextCursor
  } while (after)
  return agents
}

async function configRequest(
  id: string,
  patch?: Partial<FLSnapshot>,
  etag?: string,
) {
  const { data, headers } = await apiResponse<FLConfig>(
    `${serverApiPath(id)}/config`,
    {
      method: patch ? 'PATCH' : 'GET',
      data: patch,
      headers: etag ? { 'If-Match': etag } : undefined,
    },
  )
  return {
    config: data,
    etag:
      typeof headers.etag === 'string'
        ? headers.etag
        : `"fl-${data.serverId}-v${data.configVersion}"`,
  }
}

export const getFLConfig = (id: string) => configRequest(id)
export const rotateFLKey = (id: string) =>
  api<{ serverId: string; apiKey: string }>(
    `${serverApiPath(id)}/rotate-key`,
    'POST',
  )
export const deleteFLServer = (id: string) =>
  api<void>(serverApiPath(id), 'DELETE')
export const patchFLConfig = (
  id: string,
  patch: Partial<FLSnapshot>,
  etag: string,
) => configRequest(id, patch, etag)

export const serverGrantsPath = (id: string) => `${serverApiPath(id)}/grants`
export const grantFLAccess = (id: string, agentId: string) =>
  api<void>(serverGrantsPath(id), 'POST', { agentId })
export const revokeFLAccess = (id: string, agentId: string) =>
  api<void>(`${serverGrantsPath(id)}/${encodeURIComponent(agentId)}`, 'DELETE')

export function isOnline(server: FLServer) {
  return server.status === 'ONLINE'
}

import { apiResponse } from '../../services/http'

export const flApiPath = '/admin/fl-servers'
export const flPagePath = '/console/admin/fl-servers'
export const flPollMs = 12_000

export type FLServer = {
  serverId: string
  name: string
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

export type FLSettings = {
  round: {
    min_clients: number
    max_clients: number
    round_timeout_sec: number
    schedule_cron: string
    schedule_timezone: string
  }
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
export const patchFLConfig = (
  id: string,
  patch: Partial<FLSnapshot>,
  etag: string,
) => configRequest(id, patch, etag)

export function isOnline(server: FLServer, now = Date.now()) {
  return Boolean(
    server.lastHeartbeat && now - Date.parse(server.lastHeartbeat) < 180_000,
  )
}

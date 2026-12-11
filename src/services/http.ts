import { clearSession, sessionToken } from '../store/session'
import i18n from '../locales/i18n'
import axios from 'axios'
import type {
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios'

export type Page = { nextCursor: string | null }
export class ApiError extends Error {
  status: number
  readonly details?: Record<string, unknown>

  constructor(status: number, message: string, details?: Record<string, unknown>) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const overloadMessage = () => i18n.t('http.the_system_is_busy_try_again')

const publicClient = axios.create({ timeout: 15000 })
const authenticated = axios.create({ timeout: 15000 })
let refreshing: Promise<boolean> | null = null
export const csrf = { 'x-bktraffic-csrf': '1' }

type AuthRequest = InternalAxiosRequestConfig & {
  retried?: boolean
  sessionRevision?: number
}
authenticated.interceptors.request.use((config: AuthRequest) => {
  config.sessionRevision ??= sessionToken.revision
  if (sessionToken.accessToken)
    config.headers.set('Authorization', `Bearer ${sessionToken.accessToken}`)
  return config
})

authenticated.interceptors.response.use(undefined, async (error: unknown) => {
  if (
    !axios.isAxiosError(error) ||
    error.response?.status !== 401 ||
    !error.config
  )
    throw error
  if (sessionToken.ending) throw error
  const config: AuthRequest = error.config
  if (config.retried || config.sessionRevision !== sessionToken.revision)
    throw error
  config.retried = true
  const sentHeader = config.headers.get('Authorization')
  let restored: boolean
  try {
    restored =
      Boolean(
        sessionToken.accessToken &&
        sentHeader !== `Bearer ${sessionToken.accessToken}`,
      ) || (await refresh())
  } catch (refreshError) {
    expire(config.sessionRevision)
    throw refreshError
  }
  if (restored && config.sessionRevision === sessionToken.revision)
    return authenticated.request(config)
  expire(config.sessionRevision)
  throw error
})

function expire(previousRevision: number | undefined) {
  if (sessionToken.revision !== previousRevision) return
  clearSession()
  window.dispatchEvent(new Event('bktraffic:session-expired'))
}

async function jsonResponse<T>(
  client: AxiosInstance,
  path: string,
  config?: AxiosRequestConfig,
) {
  try {
    const { status, data, headers } = await client.request<T>({
      ...config,
      url: path,
    })
    if (status === 204 || (status === 202 && (data == null || data === '')))
      return { data: undefined as T, headers }
    if (!data || typeof data !== 'object')
      throw new ApiError(
        0,
        i18n.t('http.the_server_returned_an_unexpected_response'),
      )
    return { data, headers }
  } catch (error) {
    if (!axios.isAxiosError<Record<string, unknown>>(error)) throw error
    const status = error.response?.status ?? 0
    if (status === 429 || status === 503) {
      window.dispatchEvent(new Event('bktraffic:overloaded'))
      throw new ApiError(status, overloadMessage())
    }
    const details = error.response?.data
    const message = details?.message
    const detail = Array.isArray(message)
      ? message
          .filter((entry): entry is string => typeof entry === 'string')
          .join('. ')
      : typeof message === 'string'
        ? message
        : ''
    throw new ApiError(
      status,
      (details?.code === 'PENDING_QUOTA_ORDERS' && i18n.t('billing.resolve_pending_orders')) ||
        detail ||
        (status
          ? i18n.t('http.the_server_returned_http', { value1: status })
          : i18n.t('http.couldn_t_connect_to_the_bktraffic')),
      details,
    )
  }
}

async function json<T>(
  client: AxiosInstance,
  path: string,
  config?: AxiosRequestConfig,
) {
  return (await jsonResponse<T>(client, path, config)).data
}

export function apiResponse<T>(path: string, config?: AxiosRequestConfig) {
  return jsonResponse<T>(authenticated, path, config)
}

export async function awaitPendingRefresh() {
  await refreshing?.catch(() => false)
}

export function refresh() {
  if (refreshing) return refreshing
  const currentRevision = sessionToken.revision
  refreshing = json<{ access_token: string }>(publicClient, '/auth/refresh', {
    method: 'POST',
    headers: csrf,
  })
    .then(({ access_token }) => {
      if (currentRevision !== sessionToken.revision) return false
      sessionToken.accessToken = access_token
      return true
    })
    .catch((error: unknown) => {
      if (error instanceof ApiError && [401, 403].includes(error.status))
        return false
      throw error
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

export function publicApi<T>(path: string, config?: AxiosRequestConfig) {
  return json<T>(publicClient, path, config)
}

export function api<T>(
  path: string,
  method = 'GET',
  data?: unknown,
  config?: Pick<AxiosRequestConfig, 'params' | 'signal'>,
) {
  return json<T>(authenticated, path, { ...config, method, data })
}

export function cursor(path: string, value?: string | null, name = 'after') {
  return value ? `${path}?${name}=${encodeURIComponent(value)}` : path
}

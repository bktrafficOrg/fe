import {
  api,
  awaitPendingRefresh,
  csrf,
  publicApi,
} from '../../../services/http'
import {
  clearSession,
  sessionToken,
  setAccessToken,
} from '../../../store/session'
import type { Profile } from '../types'

export async function login(email: string, password: string) {
  const { access_token } = await publicApi<{ access_token: string }>(
    '/auth/login',
    { method: 'POST', data: { email, password } },
  )
  setAccessToken(access_token)
  return api<Profile>('/users/me')
}

export async function logout() {
  sessionToken.ending = true
  try {
    await awaitPendingRefresh()
    await publicApi('/auth/logout', { method: 'POST', headers: csrf })
    clearSession()
  } finally {
    sessionToken.ending = false
  }
}

export function providers() {
  return publicApi<{ google: boolean }>('/auth/providers')
}

export function publicPost(path: string, data: unknown) {
  return publicApi(path, { method: 'POST', data })
}

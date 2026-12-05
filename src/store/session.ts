export const sessionToken = {
  accessToken: null as string | null,
  revision: 0,
  ending: false,
}

export function setAccessToken(token: string) {
  sessionToken.revision += 1
  sessionToken.accessToken = token
}

export function clearSession() {
  sessionToken.revision += 1
  sessionToken.accessToken = null
}

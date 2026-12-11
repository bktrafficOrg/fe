import { agentQuotaPath } from '../billing/route'

const postLoginRedirect = 'postLoginRedirect'

function loginDestination(value: string | null) {
  if (value === '/console') return value
  if (value === agentQuotaPath) return value
  if (
    value?.startsWith(agentQuotaPath) &&
    /^\?orderCode=\d+(?:&cancel=true)?$/.test(
      value.slice(agentQuotaPath.length),
    )
  ) {
    return value
  }
  return '/'
}

export function billingSignInPath() {
  const params = new URLSearchParams(window.location.search)
  const orderCode = params.get('orderCode')
  const checkout = new URLSearchParams()
  if (orderCode && /^\d+$/.test(orderCode)) {
    checkout.set('orderCode', orderCode)
    if (params.get('cancel') === 'true' || params.get('status') === 'CANCELLED')
      checkout.set('cancel', 'true')
  }
  const destination = agentQuotaPath + (checkout.size ? '?' + checkout : '')
  return '/auth/login?' + new URLSearchParams({ redirect: destination })
}

export function getLoginRedirect() {
  return loginDestination(
    new URLSearchParams(window.location.search).get('redirect'),
  )
}

export function beginGoogleSignIn() {
  try {
    window.sessionStorage.setItem(postLoginRedirect, getLoginRedirect())
  } catch {
    // Google sign-in still works if the browser restricts session storage.
  }
  window.location.assign('/auth/google?console=1')
}

export function takePostLoginRedirect() {
  try {
    const destination = window.sessionStorage.getItem(postLoginRedirect)
    window.sessionStorage.removeItem(postLoginRedirect)
    return loginDestination(destination)
  } catch {
    return '/'
  }
}

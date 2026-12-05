const postLoginRedirect = 'postLoginRedirect'

function loginDestination(value: string | null) {
  return value === '/console' ? '/console' : '/'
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

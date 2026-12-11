import { useTranslation } from 'react-i18next'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Alert, CircularProgress, Snackbar } from '@mui/material'
import { clearSession } from './store/session'
import { api, overloadMessage, refresh } from './services/http'
import type { Profile } from './features/auth/types'
import { logout } from './features/auth/services/session'
import {
  getLoginRedirect,
  takePostLoginRedirect,
} from './features/auth/redirect'
import Landing from './pages/Landing'
import Guide from './pages/Guide'
import { Brand } from './components/ui'
import { message, useAction } from './utils/forms'

import { SignIn } from './features/auth'

import { AppearanceProvider } from './layouts/AppearanceProvider'

const Console = lazy(() => import('./layouts/Console'))
const TrafficMap = lazy(
  () => import('./features/map/components/TrafficMapPage'),
)

const aliases: Record<string, string> = {
  '/map': '/',
  '/about': '/guide',
  '/about-us': '/guide',
  '/auth': '/auth/login',
  '/console/account': '/console/settings',
  '/console/subscriptions': '/console/billing',
  '/billing/return': '/console/billing',
  '/billing/cancel': '/console/billing',
  '/console/users': '/console/admin/users',
  '/console/requests': '/console/admin/users',
  '/console/admin/requests': '/console/admin/users',
  '/console/admin/approvals': '/console/admin/users',
  '/console/admin/subscription-requests': '/console/admin/users',
  '/admin': '/console/admin/fl-servers',
  '/console/admin': '/console/admin/fl-servers',
  '/console/admin/dashboard': '/console/admin/fl-servers',
  '/console/admin/topology-stats': '/console/admin/agents',
}

const adminHome = '/console/admin/fl-servers'

function locationPath() {
  return window.location.pathname.replace(/\/$/, '') || '/'
}

function App() {
  const { t } = useTranslation()

  const [rawPath, setPath] = useState(locationPath)
  const [profile, setProfile] = useState<Profile | null>(null)
  const consoleEntry = rawPath === '/console' || rawPath === '/console/overview'
  const path =
    consoleEntry && profile
      ? profile.role === 'ADMIN'
        ? adminHome
        : '/console/agents'
      : (aliases[rawPath] ?? rawPath)
  const hasLegacyApprovalTab =
    path === '/console/admin/users' &&
    new URLSearchParams(window.location.search).get('tab') === 'approvals'
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(0)
  const logoutAction = useAction()
  const inConsole = path === '/console' || path.startsWith('/console/')
  const inAuth = path.startsWith('/auth/')
  const loading = (inConsole || path === '/auth/login') && !checked && !profile
  const restoreSession = (path === '/' || loading) && !checked && !profile

  const navigate = useCallback((next: string, replace = false) => {
    if (next !== window.location.pathname + window.location.search) {
      if (replace) window.history.replaceState(null, '', next)
      else window.history.pushState(null, '', next)
    }
    setPath(locationPath())
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const pop = () => setPath(locationPath())
    const expired = () => {
      const requested = locationPath()
      const wasInConsole =
        requested === '/console' || requested.startsWith('/console/')
      setProfile(null)
      setChecked(true)
      if (wasInConsole) navigate('/auth/login', true)
    }
    const overloaded = () => setToast((current) => current + 1)
    const restoredPage = (event: PageTransitionEvent) => {
      if (event.persisted && locationPath().startsWith('/console'))
        window.location.reload()
    }
    window.addEventListener('pageshow', restoredPage)
    window.addEventListener('popstate', pop)
    window.addEventListener('bktraffic:session-expired', expired)
    window.addEventListener('bktraffic:overloaded', overloaded)
    return () => {
      window.removeEventListener('pageshow', restoredPage)
      window.removeEventListener('popstate', pop)
      window.removeEventListener('bktraffic:session-expired', expired)
      window.removeEventListener('bktraffic:overloaded', overloaded)
    }
  }, [navigate])

  useEffect(() => {
    let active = true
    queueMicrotask(() => {
      if (!active) return
      if (rawPath !== path || hasLegacyApprovalTab) {
        const query = new URLSearchParams(window.location.search)
        if (hasLegacyApprovalTab) query.delete('tab')
        navigate(query.size ? `${path}?${query}` : path, true)
      } else if (inConsole && checked && !profile) {
        navigate('/auth/login', true)
      } else if (path === '/auth/login' && profile) {
        takePostLoginRedirect()
        navigate(getLoginRedirect(), true)
      }
    })
    return () => {
      active = false
    }
  }, [rawPath, path, hasLegacyApprovalTab, inConsole, checked, profile, navigate])

  useEffect(() => {
    if (!restoreSession) return
    let current = true
    async function restore() {
      try {
        const restored = await refresh()
        if (!current) return
        if (!restored) {
          if (path === '/') takePostLoginRedirect()
          return
        }

        const result = await api<Profile>('/users/me')
        if (!current) return
        setProfile(result)

        // The backend Google callback redirects back to the map after setting the refresh cookie.
        if (path === '/') {
          const destination = takePostLoginRedirect()
          if (destination !== '/') navigate(destination, true)
        }
      } catch (error) {
        if (current) setError(message(error))
      } finally {
        if (current) setChecked(true)
      }
    }
    void restore()
    return () => {
      current = false
    }
  }, [restoreSession, path, navigate])

  function endSession() {
    clearSession()
    takePostLoginRedirect()
    setProfile(null)
    setChecked(true)
    setError('')
    navigate('/', true)
  }

  function handleLogout() {
    void logoutAction.run(async () => {
      await logout()
      endSession()
    })
  }

  return (
    <AppearanceProvider>
      {path === '/' ? (
        <Suspense
          fallback={
            <main className="boot">
              <CircularProgress
                size={24}
                aria-label={t('traffic_map.loading')}
              />
            </main>
          }
        >
          <TrafficMap
            profile={profile}
            navigate={navigate}
            onLogout={handleLogout}
            loggingOut={logoutAction.busy}
            logoutError={logoutAction.error}
          />
        </Suspense>
      ) : path === '/guide' ? (
        <Guide />
      ) : !inConsole && !inAuth ? (
        <Landing
          onConsole={() => navigate('/console')}
          onMap={() => navigate('/')}
        />
      ) : loading ||
        (inConsole && (!profile || rawPath !== path)) ||
        (path === '/auth/login' && profile) ? (
        <main className="boot">
          <Brand />
          <CircularProgress size={24} />
          <p>{t('app.restoring_your_session')}</p>
        </main>
      ) : inConsole && profile ? (
        <Suspense
          fallback={
            <main className="boot">
              <CircularProgress size={24} />
            </main>
          }
        >
          <Console
            key={profile.userId}
            path={path}
            profile={profile}
            navigate={navigate}
            onProfile={(next) =>
              setProfile((current) =>
                current?.userId === next.userId ? next : current,
              )
            }
            onEnd={endSession}
            onLogout={handleLogout}
            loggingOut={logoutAction.busy}
            logoutError={logoutAction.error}
          />
        </Suspense>
      ) : null}
      {inAuth && !(path === '/auth/login' && profile) && (
        <div hidden={loading}>
          <SignIn
            path={path}
            navigate={navigate}
            connectionError={error}
            onProfile={(user) => {
              setProfile(user)
              setError('')
              setChecked(true)
              takePostLoginRedirect()
              navigate(getLoginRedirect(), true)
            }}
          />
        </div>
      )}
      <Snackbar
        key={toast}
        open={toast > 0}
        autoHideDuration={6000}
        onClose={() => setToast(0)}
      >
        <Alert severity="warning" onClose={() => setToast(0)}>
          {overloadMessage()}
        </Alert>
      </Snackbar>
    </AppearanceProvider>
  )
}

export default App

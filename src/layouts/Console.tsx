import { useTranslation } from 'react-i18next'
import { lazy, Suspense } from 'react'
import ArrowBack from '@mui/icons-material/ArrowBack'
import DashboardOutlined from '@mui/icons-material/DashboardOutlined'
import DnsOutlined from '@mui/icons-material/DnsOutlined'
import QueryStatsOutlined from '@mui/icons-material/QueryStatsOutlined'
import PeopleOutline from '@mui/icons-material/PeopleAltOutlined'
import PlaylistAddCheck from '@mui/icons-material/PlaylistAddCheck'
import TerminalOutlined from '@mui/icons-material/TerminalOutlined'
import { Button } from '@mui/material'
import type { Profile } from '../features/auth/types'
import type { AgentStats } from '../features/agents/types'
import { Dashboard } from '../pages/Dashboard'
import { useResource } from '../hooks/useApi'
import { ConsoleHeader } from './ConsoleHeader'
import { Brand, ErrorNote } from '../components/ui'

const Agents = lazy(() =>
  import('../features/agents').then((module) => ({ default: module.Agents })),
)
const CreateAgentWizard = lazy(
  () => import('../features/agents/components/CreateAgentWizard'),
)
const AgentDetail = lazy(() =>
  import('../features/agents').then((module) => ({
    default: module.AgentDetail,
  })),
)
const Requests = lazy(() =>
  import('../features/admin/components/Requests').then((module) => ({
    default: module.Requests,
  })),
)
const Subscriptions = lazy(() =>
  import('../features/billing').then((module) => ({
    default: module.Subscriptions,
  })),
)
const Account = lazy(() =>
  import('../features/account').then((module) => ({ default: module.Account })),
)
const Users = lazy(() =>
  import('../features/admin/components/Users').then((module) => ({
    default: module.Users,
  })),
)

const AdminDashboard = lazy(() =>
  import('../features/admin/components/Statistics').then((module) => ({
    default: module.AdminDashboard,
  })),
)
const TopologyStats = lazy(() =>
  import('../features/admin/components/Statistics').then((module) => ({
    default: module.TopologyStats,
  })),
)

const adminNav = [
  {
    path: '/console/admin/dashboard',
    Icon: DashboardOutlined,
    label: 'admin.dashboard',
  },
  {
    path: '/console/admin/approvals',
    Icon: PlaylistAddCheck,
    label: 'admin.approvals',
  },
  {
    path: '/console/admin/users',
    Icon: PeopleOutline,
    label: 'admin.user_management',
  },
  {
    path: '/console/admin/topology-stats',
    Icon: QueryStatsOutlined,
    label: 'admin.topology_stats',
  },
]
const userNav = [
  { path: '/console', Icon: DashboardOutlined, label: 'console.overview' },
  { path: '/console/agents', Icon: DnsOutlined, label: 'console.edge_agents' },
]

export default function Console({
  path,
  profile,
  navigate,
  onProfile,
  onEnd,
  onLogout,
  loggingOut,
  logoutError,
}: {
  path: string
  profile: Profile
  navigate: (path: string) => void
  onProfile: (profile: Profile) => void
  onEnd: () => void
  onLogout: () => void
  loggingOut: boolean
  logoutError: string
}) {
  const { t } = useTranslation()

  const admin = profile.role === 'ADMIN'
  const isCreating = path === '/console/agents/create'
  const agentId = /^\/console\/agents\/([^/]+)\/?$/.exec(path)?.[1]
  const stats = useResource<AgentStats>(admin ? null : '/agents/stats')
  const nav = admin ? adminNav : userNav
  const isBilling = path === '/console/billing'

  const header = (
    <ConsoleHeader
      name={profile.displayName || profile.email}
      onUpgradePlan={
        !admin && !isBilling ? () => navigate('/console/billing') : undefined
      }
      onSettings={() => navigate('/console/settings')}
      onLogout={onLogout}
      loggingOut={loggingOut}
    />
  )

  if (!admin && isBilling) {
    return (
      <div className="billing-layout">
        {header}
        <main className="console-body billing-body">
          <Button
            variant="outlined"
            size="small"
            startIcon={<ArrowBack fontSize="small" />}
            color="inherit"
            onClick={() => navigate('/console/overview')}
            sx={{ color: 'text.primary', borderColor: 'divider', mb: 3 }}
          >
            {t('console.back_to_overview')}
          </Button>
          <ErrorNote error={logoutError} />
          <Suspense
            fallback={<p className="loading">{t('console.loading_page')}</p>}
          >
            <Subscriptions profile={profile} onProfile={onProfile} />
          </Suspense>
        </main>
      </div>
    )
  }
  return (
    <div className="console">
      <aside className="sidebar">
        <Brand
          light
          sx={{
            '.sidebar > &.brand': {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gridColumn: '1 / -1',
              width: '100%',
              marginInline: 0,
              gap: 1,
              minHeight: 32,
              fontSize: '1.25rem',
              letterSpacing: '-0.025em',
            },
            '& .brand-icon': {
              width: 24,
              height: 24,
              bgcolor: 'transparent',
              color: '#edb29a',
            },
            '&.brand-light > span:last-child > span': { color: 'inherit' },
          }}
        />
        <div className="workspace">
          <span className="workspace-icon">
            <TerminalOutlined fontSize="small" />
          </span>
          <div>
            <strong>{t('console.console')}</strong>
            <span>{admin ? t('common.administrator') : t('common.users')}</span>
          </div>
        </div>
        <nav aria-label={t('console.console')}>
          {nav.map(({ path: href, Icon, label }) => {
            const active =
              path === href ||
              (href === '/console' && path === '/console/overview') ||
              (href !== '/console' && path.startsWith(href + '/'))
            return (
              <a
                href={href}
                className={active ? 'active' : ''}
                aria-current={active ? 'page' : undefined}
                key={href}
                onClick={(event) => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return
                  event.preventDefault()
                  navigate(href)
                }}
              >
                <Icon fontSize="small" />
                <span>{t(label)}</span>
              </a>
            )
          })}
        </nav>
      </aside>
      <main className="console-main">
        {header}
        <div className="console-body">
          <ErrorNote error={logoutError || stats.error} />
          <Suspense
            fallback={<p className="loading">{t('console.loading_page')}</p>}
          >
            {path === '/console/settings' ? (
              <Account profile={profile} onProfile={onProfile} onEnd={onEnd} />
            ) : admin ? (
              path === '/console/admin/approvals' ? (
                <Requests />
              ) : path === '/console/admin/users' ? (
                <Users />
              ) : path === '/console/admin/topology-stats' ? (
                <TopologyStats />
              ) : path === '/console' || path === '/console/admin/dashboard' ? (
                <AdminDashboard />
              ) : path === '/console/agents' ||
                agentId ||
                path === '/console/billing' ? (
                <ErrorNote error={t('console.this_page_is_for_users_who')} />
              ) : (
                <ErrorNote error={t('console.page_not_found')} />
              )
            ) : path.startsWith('/console/admin/') ? (
              <ErrorNote
                error={t('console.only_administrators_can_access_this_page')}
              />
            ) : isCreating ? (
              <CreateAgentWizard
                navigate={navigate}
                onCreated={stats.reload}
                quotaFull={Boolean(
                  stats.data &&
                  stats.data.quotaUsed >=
                    (stats.data.maxAgentsAllowed ?? profile.maxAgentsAllowed),
                )}
              />
            ) : agentId ? (
              <AgentDetail
                key={agentId}
                agentId={agentId}
                navigate={navigate}
                onChanged={stats.reload}
              />
            ) : path === '/console/agents' ? (
              <Agents
                profile={profile}
                navigate={navigate}
                stats={stats.data}
                refreshStats={stats.reload}
              />
            ) : (
              <Dashboard
                profile={profile}
                stats={stats.data}
                navigate={navigate}
              />
            )}
          </Suspense>
        </div>
      </main>
    </div>
  )
}

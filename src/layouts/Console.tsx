import { useTranslation } from 'react-i18next'
import { lazy, Suspense } from 'react'
import ArrowBack from '@mui/icons-material/ArrowBack'
import DnsOutlined from '@mui/icons-material/DnsOutlined'
import PeopleOutline from '@mui/icons-material/PeopleAltOutlined'
import TerminalOutlined from '@mui/icons-material/TerminalOutlined'
import HubOutlined from '@mui/icons-material/HubOutlined'
import { Button } from '@mui/material'
import type { Profile } from '../features/auth/types'
import { agentQuotaPath } from '../features/billing/route'
import type { AgentStats } from '../features/agents/types'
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
const AgentQuotaPage = lazy(() =>
  import('../features/billing').then((module) => ({
    default: module.AgentQuotaPage,
  })),
)
const Account = lazy(() =>
  import('../features/account').then((module) => ({ default: module.Account })),
)
const UserManagement = lazy(
  () => import('../features/admin/components/UserManagement'),
)
const FLServerListPage = lazy(() => import('../features/fl/FLServerListPage'))
const FLServerDetailPage = lazy(
  () => import('../features/fl/FLServerDetailPage'),
)

const adminNav = [
  { path: '/console/admin/fl-servers', Icon: HubOutlined, label: 'fl.servers' },
  {
    path: '/console/admin/agents',
    Icon: DnsOutlined,
    label: 'console.edge_agents',
  },
  {
    path: '/console/admin/users',
    Icon: PeopleOutline,
    label: 'admin.users_and_access',
  },
]
const userNav = [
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
  const agentListPath = admin ? '/console/admin/agents' : '/console/agents'
  const isCreating = path === agentListPath + '/create'
  const agentId = /^\/console\/agents\/([^/]+)\/?$/.exec(path)?.[1]
  const adminAgentId = /^\/console\/admin\/agents\/([^/]+)$/.exec(path)?.[1]
  const flServerId = /^\/console\/admin\/fl-servers\/([^/]+)$/.exec(path)?.[1]
  const stats = useResource<AgentStats>(admin ? null : '/agents/stats')
  const agentQuota = stats.data?.agentQuota ?? profile.agentQuota
  const nav = admin ? adminNav : userNav
  const isBilling = path === agentQuotaPath

  const header = (
    <ConsoleHeader
      name={profile.displayName || profile.email}
      onTopUp={
        !admin && !isBilling ? () => navigate(agentQuotaPath) : undefined
      }
      onSettings={() => navigate('/console/settings')}
      onBackToMap={() => navigate('/')}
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
            onClick={() => navigate('/console/agents')}
            sx={{ color: 'text.primary', borderColor: 'divider', mb: 3 }}
          >
            {t('console.back_to_agents')}
          </Button>
          <ErrorNote error={logoutError} />
          <Suspense
            fallback={<p className="loading">{t('console.loading_page')}</p>}
          >
            <AgentQuotaPage
              onProfile={(updated) => {
                onProfile(updated)
                stats.reload()
              }}
            />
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
              path === href || path.startsWith(href + '/')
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
            ) : isCreating ? (
              <CreateAgentWizard
                navigate={navigate}
                agentListPath={agentListPath}
                ownerId={profile.userId}
                onCreated={stats.reload}
                quota={admin ? undefined : agentQuota}
                usedAgents={stats.data?.quotaUsed}
              />
            ) : admin ? (
              path === '/console/admin/users' ? (
                <UserManagement />
              ) : path === '/console/admin/agents' ? (
                <Agents
                  profile={profile}
                  navigate={navigate}
                  refreshStats={stats.reload}
                />
              ) : adminAgentId ? (
                <AgentDetail
                  key={adminAgentId}
                  agentId={adminAgentId}
                  navigate={navigate}
                  onChanged={stats.reload}
                  agentListPath={agentListPath}
                  ownerId={profile.userId}
                />
              ) : path === '/console/admin/fl-servers' ? (
                <FLServerListPage navigate={navigate} />
              ) : flServerId ? (
                <FLServerDetailPage
                  key={flServerId}
                  serverId={flServerId}
                  navigate={navigate}
                />
              ) : path === '/console/agents' ||
                agentId ||
                isBilling ? (
                <ErrorNote error={t('console.this_page_is_for_users_who')} />
              ) : (
                <ErrorNote error={t('console.page_not_found')} />
              )
            ) : path.startsWith('/console/admin/') ? (
              <ErrorNote
                error={t('console.only_administrators_can_access_this_page')}
              />
            ) : agentId ? (
              <AgentDetail
                key={agentId}
                agentId={agentId}
                navigate={navigate}
                onChanged={stats.reload}
                agentListPath={agentListPath}
                ownerId={profile.userId}
              />
            ) : path === '/console/agents' ? (
              <Agents
                profile={profile}
                navigate={navigate}
                stats={stats.data}
                refreshStats={stats.reload}
              />
            ) : (
              <ErrorNote error={t('console.page_not_found')} />
            )}
          </Suspense>
        </div>
      </main>
    </div>
  )
}

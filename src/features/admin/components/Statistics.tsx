import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import PeopleOutline from '@mui/icons-material/PeopleAltOutlined'
import LayersOutlined from '@mui/icons-material/LayersOutlined'
import WorkspacePremiumOutlined from '@mui/icons-material/WorkspacePremiumOutlined'
import DnsOutlined from '@mui/icons-material/DnsOutlined'
import HubOutlined from '@mui/icons-material/HubOutlined'
import PowerOutlined from '@mui/icons-material/PowerOutlined'
import SensorsOutlined from '@mui/icons-material/SensorsOutlined'
import { Badge, ErrorNote } from '../../../components/ui'
import { useResource } from '../../../hooks/useApi'

const healthStates = [
  'HEALTHY',
  'DISCONNECTED',
  'DEGRADED',
  'WAITING',
  'INACTIVE',
  'UNCONFIGURED',
] as const

type UserStats = { totalUsers: number; freeUsers: number; plusUsers: number }
type TopologyStatsData = {
  totalAgents: number
  enabledAgents: number
  totalNodes: number
  health: Record<(typeof healthStates)[number], number>
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value?: number
}) {
  const { i18n } = useTranslation()
  const format = new Intl.NumberFormat(i18n.resolvedLanguage)
  return (
    <div className="stat">
      {icon}
      <span>{label}</span>
      <strong>{value === undefined ? '—' : format.format(value)}</strong>
    </div>
  )
}

function Breakdown({
  title,
  total,
  rows,
}: {
  title: string
  total: number
  rows: { id: string; label: ReactNode; count: number }[]
}) {
  const { i18n } = useTranslation()
  const format = new Intl.NumberFormat(i18n.resolvedLanguage)
  return (
    <section className="panel settings-card health-chart admin-breakdown">
      <h2>{title}</h2>
      <ul>
        {rows.map(({ id, label, count }) => (
          <li key={id}>
            <span>{label}</span>
            <div className="health-track" aria-hidden="true">
              <div
                className={`status-${id.toLowerCase()}`}
                style={{ width: `${total ? (count * 100) / total : 0}%` }}
              />
            </div>
            <strong>{format.format(count)}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function AdminDashboard() {
  const { t } = useTranslation()
  const { data, loading, error } = useResource<UserStats>('/admin/stats/users')
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('admin.dashboard')}</h1>
          <p>{t('admin.dashboard_description')}</p>
        </div>
      </div>
      <ErrorNote error={error} />
      {loading && <p role="status">{t('console.loading_page')}</p>}
      <div className="stats">
        <Stat
          icon={<PeopleOutline />}
          label={t('admin.total_users')}
          value={data?.totalUsers}
        />
        <Stat
          icon={<LayersOutlined />}
          label={t('admin.free_users')}
          value={data?.freeUsers}
        />
        <Stat
          icon={<WorkspacePremiumOutlined />}
          label={t('admin.plus_users')}
          value={data?.plusUsers}
        />
      </div>
      {data && (
        <Breakdown
          title={t('admin.subscription_breakdown')}
          total={data.totalUsers}
          rows={[
            { id: 'free', label: 'FREE', count: data.freeUsers },
            { id: 'plus', label: 'PLUS', count: data.plusUsers },
            {
              id: 'other',
              label: t('admin.other_users'),
              count: data.totalUsers - data.freeUsers - data.plusUsers,
            },
          ]}
        />
      )}
    </>
  )
}

export function TopologyStats() {
  const { t } = useTranslation()
  const { data, loading, error } = useResource<TopologyStatsData>(
    '/admin/stats/topology',
    30_000,
  )
  const reportingAgents = data && data.health.HEALTHY + data.health.DEGRADED
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('admin.topology_stats')}</h1>
          <p>{t('admin.topology_description')}</p>
        </div>
      </div>
      <ErrorNote error={error} />
      {loading && <p role="status">{t('console.loading_page')}</p>}
      <div className="stats topology-stat-cards">
        <Stat
          icon={<DnsOutlined />}
          label={t('admin.total_agents')}
          value={data?.totalAgents}
        />
        <Stat
          icon={<PowerOutlined />}
          label={t('admin.enabled_agents')}
          value={data?.enabledAgents}
        />
        <Stat
          icon={<SensorsOutlined />}
          label={t('admin.reporting_agents')}
          value={reportingAgents}
        />
        <Stat
          icon={<HubOutlined />}
          label={t('admin.total_nodes')}
          value={data?.totalNodes}
        />
      </div>
      {data && (
        <Breakdown
          title={t('dashboard.agent_health')}
          total={data.totalAgents}
          rows={healthStates.map((status) => ({
            id: status,
            label: <Badge status={status} />,
            count: data.health[status],
          }))}
        />
      )}
    </>
  )
}

import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import DnsOutlined from '@mui/icons-material/DnsOutlined'
import HubOutlined from '@mui/icons-material/HubOutlined'
import LayersOutlined from '@mui/icons-material/LayersOutlined'
import type { Profile } from '../features/auth/types'
import type { AgentHealth, AgentStats } from '../features/agents/types'
import type { CurrentSubscriptions } from '../features/billing/types'
import { useResource } from '../hooks/useApi'
import { ErrorNote } from '../components/ui'
import { ConsoleStat } from '../components/ConsoleStat'
import { AgentHealthBreakdown } from '../features/agents/components/AgentHealthBreakdown'

const detailCardSx = {
  p: { xs: 2, sm: 2.5 },
  bgcolor: 'var(--panel)',
  borderColor: 'var(--line)',
} as const

export function Dashboard({
  profile,
  stats,
  navigate,
}: {
  profile: Profile
  stats: AgentStats | undefined
  navigate: (path: string) => void
}) {
  const { t } = useTranslation()

  const current = useResource<CurrentSubscriptions>(
    '/users/me/subscriptions/current',
  )
  const health = useResource<Record<AgentHealth['status'], number>>(
    '/agents/health',
    30_000,
  )
  const quota = stats?.maxAgentsAllowed ?? profile.maxAgentsAllowed
  const used = stats?.quotaUsed
  const quotaFull =
    used !== undefined && used >= quota && (used > 0 || quota > 0)
  const usedPercent =
    quota > 0 ? Math.min(100, ((used ?? 0) * 100) / quota) : quotaFull ? 100 : 0

  return (
    <>
      <Stack spacing={0.5} sx={{ mb: 3 }}>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
          {t('console.overview')}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ overflowWrap: 'anywhere' }}
        >
          {t('dashboard.greeting', {
            name: profile.displayName || profile.email,
          })}
        </Typography>
      </Stack>
      <ErrorNote error={current.error || health.error} />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: { xs: 1, sm: 2 },
          mb: 2,
        }}
      >
        <ConsoleStat
          icon={<LayersOutlined />}
          label={t('common.current_plan')}
          value={
            current.loading
              ? '…'
              : (current.data?.active?.plan ?? t('common.no_plan'))
          }
        />
        <ConsoleStat
          icon={<DnsOutlined />}
          label={t('dashboard.agents_allowed_to_connect')}
          value={`${stats?.enabledAgents ?? '—'} / ${quota}`}
        />
        <ConsoleStat
          icon={<HubOutlined />}
          label={t('dashboard.managed_nodes')}
          value={stats?.managedNodes ?? '—'}
        />
      </Box>
      <Paper
        component="section"
        variant="outlined"
        aria-labelledby="agent-health-heading"
        sx={{ ...detailCardSx, mb: 2 }}
      >
        <Stack spacing={2}>
          <Box>
            <Typography
              component="h2"
              variant="h6"
              id="agent-health-heading"
              sx={{ fontWeight: 700 }}
            >
              {t('dashboard.agent_health')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('dashboard.health_is_based_on_predictions_received')}
            </Typography>
          </Box>
          {health.data ? (
            <AgentHealthBreakdown counts={health.data} />
          ) : health.loading ? (
            <Typography role="status" variant="body2" color="text.secondary">
              {t('dashboard.loading_agent_signals')}
            </Typography>
          ) : null}
        </Stack>
      </Paper>
      <Paper
        component="section"
        variant="outlined"
        aria-labelledby="agent-quota-heading"
        sx={{
          ...detailCardSx,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box sx={{ flex: '1 1 15rem', minWidth: 0 }}>
          <Typography
            component="h2"
            variant="h6"
            id="agent-quota-heading"
            sx={{ fontWeight: 700 }}
          >
            {t('common.agent_quota')}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            id="agent-quota-usage"
          >
            {t('dashboard.of_slots_used_paused_agents_still', {
              value1: used ?? '—',
              value2: quota,
            })}
          </Typography>
          {used !== undefined && (
            <LinearProgress
              variant="determinate"
              color={quotaFull ? 'warning' : 'primary'}
              value={usedPercent}
              aria-labelledby="agent-quota-heading"
              aria-describedby="agent-quota-usage"
              sx={{ mt: 1, height: 5, borderRadius: 5 }}
            />
          )}
        </Box>
        <Button
          size="small"
          variant="contained"
          onClick={() => navigate('/console/billing')}
          sx={{ flexShrink: 0 }}
        >
          {t('dashboard.manage_plan')}
        </Button>
      </Paper>
    </>
  )
}

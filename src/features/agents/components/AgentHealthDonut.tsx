import { useTranslation } from 'react-i18next'
import {
  Box,
  LinearProgress,
  Paper,
  Stack,
  Typography,
  useTheme,
} from '@mui/material'
import { ErrorNote } from '../../../components/ui'
import type { AgentHealth } from '../types'

export type HealthCounts = Record<AgentHealth['status'], number>
export type FleetStats = {
  health: HealthCounts
  totalAgents: number
  totalNodes: number
  enabledAgents: number
}

const statusLabels: Record<AgentHealth['status'], string> = {
  HEALTHY: 'ui.healthy',
  DISCONNECTED: 'ui.disconnected',
  WAITING: 'ui.waiting_for_data',
  DEGRADED: 'ui.partial_signal_loss',
  INACTIVE: 'ui.monitoring_inactive',
  UNCONFIGURED: 'ui.no_routes',
}

export function AgentHealthDonut({
  counts,
  fleet,
  loading,
  error,
}: {
  counts?: HealthCounts
  fleet?: FleetStats
  loading: boolean
  error: string
}) {
  const { t, i18n } = useTranslation()
  const { palette } = useTheme()
  const colors = {
    HEALTHY: palette.success.main,
    DISCONNECTED: palette.error.main,
    WAITING: palette.info.main,
    DEGRADED: palette.warning.main,
    INACTIVE: palette.text.disabled,
    UNCONFIGURED: palette.divider,
  } satisfies Record<AgentHealth['status'], string>
  const statuses = Object.keys(colors) as AgentHealth['status'][]
  const total = statuses.reduce(
    (sum, status) => sum + (counts?.[status] ?? 0),
    0,
  )
  const format = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'percent',
    maximumFractionDigits: 1,
  })
  let position = 0
  const segments = statuses.flatMap((status) => {
    const count = counts?.[status] ?? 0
    if (!count) return []
    const start = position
    position += (count / total) * 100
    return [`${colors[status]} ${start}% ${position}%`]
  })
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby="agent-health-title"
      sx={{ p: 1.5, borderRadius: 2, boxShadow: 1 }}
    >
      <Typography
        id="agent-health-title"
        variant="subtitle1"
        component="h2"
        sx={{ fontWeight: 700 }}
      >
        {t('dashboard.agent_health')}
      </Typography>
      <ErrorNote error={error} />
      {loading && !counts && <LinearProgress sx={{ mt: 1 }} />}
      {counts && (
        <>
          <Box
            sx={{
              width: 'min(100%, 128px)',
              aspectRatio: '1',
              borderRadius: '50%',
              mx: 'auto',
              my: 1.5,
              display: 'grid',
              placeItems: 'center',
              background: total
                ? `conic-gradient(${segments.join(', ')})`
                : palette.action.hover,
            }}
          >
            <Box
              sx={{
                width: '72%',
                aspectRatio: '1',
                borderRadius: '50%',
                bgcolor: 'background.paper',
                display: 'grid',
                alignContent: 'center',
                justifyItems: 'center',
              }}
            >
              <Typography
                component="span"
                variant="h5"
                sx={{ fontWeight: 700 }}
              >
                {total}
              </Typography>
              <Typography
                component="span"
                variant="caption"
                color="text.secondary"
              >
                {t('admin.total_agents')}
              </Typography>
            </Box>
          </Box>
          <Stack
            component="ul"
            spacing={0.5}
            sx={{ listStyle: 'none', m: 0, p: 0 }}
          >
            {statuses.map((status) => (
              <Stack
                component="li"
                direction="row"
                key={status}
                sx={{ alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                    minWidth: 0,
                  }}
                >
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: colors[status],
                      flexShrink: 0,
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{ lineHeight: 1.25, overflowWrap: 'anywhere' }}
                  >
                    {t(statusLabels[status])}
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ whiteSpace: 'nowrap' }}>
                  {format.format(total ? counts[status] / total : 0)}
                </Typography>
              </Stack>
            ))}
          </Stack>
          {fleet && (
            <Stack
              spacing={0.25}
              sx={{ borderTop: 1, borderColor: 'divider', mt: 1.25, pt: 0.75 }}
            >
              <Typography variant="caption" color="text.secondary">
                {t('admin.enabled_agents')} · {fleet.enabledAgents}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t('admin.total_nodes')} · {fleet.totalNodes}
              </Typography>
            </Stack>
          )}
        </>
      )}
    </Paper>
  )
}

import { Box, Button, Card, LinearProgress, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { ErrorNote } from '../../../components/ui'
import { useResource } from '../../../hooks/useApi'
import type { CurrentSubscriptions } from '../../billing/types'

export function AgentPlanSummary({
  quota,
  used,
  managedNodes,
  onManagePlan,
}: {
  quota: number
  used?: number
  managedNodes?: number
  onManagePlan: () => void
}) {
  const { t } = useTranslation()
  const current = useResource<CurrentSubscriptions>(
    '/users/me/subscriptions/current',
  )
  const full = used !== undefined && used >= quota && (used > 0 || quota > 0)
  const progress =
    quota > 0 ? Math.min(100, ((used ?? 0) / quota) * 100) : full ? 100 : 0
  const usage = t('agents.slots_used', { used: used ?? '—', quota })

  return (
    <>
      <ErrorNote error={current.error} />
      <Card
        component="section"
        aria-label={t('common.agent_quota')}
        variant="outlined"
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr) minmax(0, 1.5fr)',
            md: 'minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr) auto',
          },
          alignItems: 'center',
          gap: { xs: 1.5, md: 2.5 },
          px: { xs: 1.5, sm: 2 },
          py: 1.25,
          bgcolor: 'var(--panel)',
          borderColor: 'var(--line)',
          borderRadius: 2,
        }}
      >
        <Box>
          <Typography variant="caption" color="text.secondary">
            {t('common.current_plan')}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {current.loading
              ? '…'
              : (current.data?.active?.plan ??
                (current.error ? '—' : t('common.no_plan')))}
          </Typography>
        </Box>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {usage}
          </Typography>
          {used !== undefined && (
            <LinearProgress
              variant="determinate"
              value={progress}
              color={full ? 'warning' : 'primary'}
              aria-label={t('common.agent_quota')}
              aria-valuetext={usage}
              sx={{ my: 0.5, height: 4, borderRadius: 4 }}
            />
          )}
          <Typography variant="caption" color="text.secondary">
            {t('agents.paused_agents_hold_slot')}
          </Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">
            {t('agents.managed_nodes_total')}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            {managedNodes ?? '—'}
          </Typography>
        </Box>
        <Button
          size="small"
          variant="outlined"
          onClick={onManagePlan}
          sx={{ justifySelf: 'end' }}
        >
          {t('agents.manage_plan')}
        </Button>
      </Card>
    </>
  )
}

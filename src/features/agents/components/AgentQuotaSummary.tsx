import { Box, Button, Card, LinearProgress, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

export function AgentQuotaSummary({
  quota,
  used,
  managedNodes,
  onTopUp,
}: {
  quota: number
  used?: number
  managedNodes?: number
  onTopUp: () => void
}) {
  const { t } = useTranslation()
  const full = used !== undefined && used >= quota && (used > 0 || quota > 0)
  const progress =
    quota > 0 ? Math.min(100, ((used ?? 0) / quota) * 100) : full ? 100 : 0
  const usage = t('agents.slots_used', { used: used ?? '—', quota })

  return (
    <Card
      component="section"
      aria-labelledby="agent-quota-heading"
      variant="outlined"
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr) minmax(0, 1.5fr)',
          sm: 'minmax(0, 2fr) minmax(0, 1fr) auto',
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
        <Typography
          id="agent-quota-heading"
          component="h2"
          variant="subtitle2"
          sx={{ fontWeight: 700 }}
        >
          {t('common.agent_quota')}
        </Typography>
        <Typography variant="body2">{usage}</Typography>
        {used !== undefined && (
          <LinearProgress
            variant="determinate"
            value={progress}
            color={full ? 'warning' : 'primary'}
            aria-labelledby="agent-quota-heading"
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
        onClick={onTopUp}
        sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, justifySelf: 'end' }}
      >
        {t('console.top_up')}
      </Button>
    </Card>
  )
}

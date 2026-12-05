import { Box, Grid, LinearProgress, Stack, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useTranslation } from 'react-i18next'
import type { AgentHealth } from '../types'

type HealthCounts = Record<AgentHealth['status'], number>

export function AgentHealthBreakdown({ counts }: { counts: HealthCounts }) {
  const { t, i18n } = useTranslation()
  const { palette } = useTheme()
  const format = new Intl.NumberFormat(i18n.resolvedLanguage)
  const statuses = [
    { status: 'HEALTHY', label: t('ui.healthy'), color: palette.success.main },
    {
      status: 'DEGRADED',
      label: t('ui.partial_signal_loss'),
      color: palette.warning.main,
    },
    {
      status: 'DISCONNECTED',
      label: t('ui.disconnected'),
      color: palette.error.main,
    },
    {
      status: 'WAITING',
      label: t('ui.waiting_for_data'),
      color: palette.info.main,
    },
    {
      status: 'INACTIVE',
      label: t('ui.monitoring_inactive'),
      color: palette.grey[300],
    },
    {
      status: 'UNCONFIGURED',
      label: t('ui.no_routes'),
      color: palette.grey[300],
    },
  ] as const
  const rows = statuses.map(({ status, ...row }) => ({
    status,
    ...row,
    count: counts[status] ?? 0,
  }))
  const total = rows.reduce((sum, { count }) => sum + count, 0)
  const segments = rows.filter(({ count }) => count > 0)
  let start = 0
  const stops = segments.flatMap(({ color, count }, index) => {
    const sweep = (count * 360) / total
    const end = index === segments.length - 1 ? 360 : start + sweep
    const gap = Math.min(2, sweep / 4)
    const segmentStops = [
      `${color} ${start}deg ${end - gap}deg`,
      `transparent ${end - gap}deg ${end}deg`,
    ]
    start = end
    return segmentStops
  })

  return (
    <Grid container spacing={3} sx={{ alignItems: 'center' }}>
      <Grid
        size={{ xs: 12, md: 4 }}
        sx={{ display: 'flex', justifyContent: 'center' }}
      >
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: { xs: 132, sm: 152 },
            maxWidth: '100%',
            aspectRatio: '1',
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              gridArea: '1 / 1',
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              bgcolor:
                segments.length === 1 ? segments[0].color : 'action.hover',
              backgroundImage:
                segments.length > 1
                  ? `conic-gradient(${stops.join(', ')})`
                  : 'none',
              maskImage:
                'radial-gradient(circle closest-side, transparent 75%, #000 76%)',
            }}
          />
          <Stack sx={{ gridArea: '1 / 1', textAlign: 'center' }}>
            <Typography
              variant="h4"
              component="span"
              sx={{ fontWeight: 700, lineHeight: 1.1 }}
            >
              {format.format(total)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('dashboard.total_agents')}
            </Typography>
          </Stack>
        </Box>
      </Grid>
      <Grid size={{ xs: 12, md: 8 }} sx={{ minWidth: 0 }}>
        <Stack
          component="ul"
          role="list"
          spacing={1.25}
          sx={{ listStyle: 'none', m: 0, p: 0 }}
        >
          {rows.map(({ status, label, color, count }) => (
            <Stack
              component="li"
              key={status}
              direction="row"
              spacing={1.25}
              sx={{ alignItems: 'center' }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  alignItems: 'center',
                  flexBasis: { xs: '52%', sm: '11rem' },
                  flexShrink: 0,
                  minWidth: 0,
                }}
              >
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: color,
                    flexShrink: 0,
                  }}
                />
                <Typography variant="body2" sx={{ lineHeight: 1.3 }}>
                  {label}
                </Typography>
              </Stack>
              <LinearProgress
                aria-hidden="true"
                variant="determinate"
                value={total ? (count * 100) / total : 0}
                sx={{
                  flex: 1,
                  height: 5,
                  borderRadius: 5,
                  bgcolor: 'action.hover',
                  '& .MuiLinearProgress-bar': {
                    bgcolor: color,
                    borderRadius: 'inherit',
                  },
                }}
              />
              <Typography
                variant="body2"
                component="strong"
                sx={{
                  minWidth: '3ch',
                  fontWeight: 700,
                  textAlign: 'right',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {format.format(count)}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Grid>
    </Grid>
  )
}

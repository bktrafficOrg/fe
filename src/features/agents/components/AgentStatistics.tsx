import { Box, Paper, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../utils/format'
import type { AgentTrainingMetrics } from '../types'

export function AgentStatistics({
  metrics,
}: {
  metrics?: AgentTrainingMetrics | null
}) {
  const { t, i18n } = useTranslation()
  const formatMetric = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumSignificantDigits: 5,
  })
  const values = metrics
    ? [
        { label: t('agents.train_loss'), value: metrics.trainLoss },
        { label: t('agents.val_loss'), value: metrics.valLoss },
        { label: t('agents.baseline_loss'), value: metrics.baselineLoss },
        { label: t('agents.training_mae'), value: metrics.mae },
        { label: t('agents.training_rmse'), value: metrics.rmse },
      ]
    : []

  return (
    <Paper
      variant="outlined"
      sx={{ p: { xs: 2, sm: 2.5 }, bgcolor: 'var(--panel)' }}
    >
      <Stack spacing={2}>
        <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
          {t('agents.latest_training')}
        </Typography>
        {metrics ? (
          <>
            <Stack
              component="dl"
              direction="row"
              spacing={2}
              useFlexGap
              sx={{ m: 0, flexWrap: 'wrap' }}
            >
              {[
                { label: t('agents.training_round'), value: metrics.roundId },
                {
                  label: t('agents.training_schema'),
                  value: metrics.schemaVersion,
                },
                {
                  label: t('agents.training_timestamp'),
                  value: formatDate(metrics.timestamp),
                },
              ].map(({ label, value }) => (
                <Box key={label}>
                  <Typography
                    component="dt"
                    variant="body2"
                    color="text.secondary"
                  >
                    {label}
                  </Typography>
                  <Typography
                    component="dd"
                    variant="body2"
                    sx={{ m: 0, fontWeight: 600 }}
                  >
                    {value}
                  </Typography>
                </Box>
              ))}
            </Stack>
            <Box
              component="dl"
              sx={{
                m: 0,
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(min(100%, 10rem), 1fr))',
                gap: 1.5,
              }}
            >
              {values.map(({ label, value }) =>
                value === undefined ? null : (
                  <Paper key={label} variant="outlined" sx={{ p: 1.5 }}>
                    <Typography
                      component="dt"
                      variant="body2"
                      color="text.secondary"
                    >
                      {label}
                    </Typography>
                    <Typography
                      component="dd"
                      variant="h6"
                      sx={{ m: 0, fontVariantNumeric: 'tabular-nums' }}
                    >
                      {formatMetric.format(value)}
                    </Typography>
                  </Paper>
                ),
              )}
            </Box>
          </>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {t('agents.no_training_metrics')}
          </Typography>
        )}
      </Stack>
    </Paper>
  )
}

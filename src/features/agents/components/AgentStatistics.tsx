import { Box, Paper, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../utils/format'
import { localTrainingStatistics } from '../localTrainingStatistics'
import type { AgentTrainingMetrics, LocalTrainingMetrics } from '../types'

export function AgentStatistics({
  metrics,
  localMetrics,
}: {
  metrics?: AgentTrainingMetrics | null
  localMetrics?: LocalTrainingMetrics | null
}) {
  const { t } = useTranslation()
  const local = localTrainingStatistics(localMetrics)
  return (
    <Stack spacing={2}>
      <TrainingPanel
        title={t('agents.latest_local_training')}
        message={local.message ? t(local.message) : undefined}
        details={
          localMetrics
            ? [{
                label: t('agents.local_training_timestamp'),
                value: formatDate(localMetrics.trainedAt),
              }]
            : []
        }
        values={local.values.map(({ label, value }) => ({ label: t(label), value }))}
      />
      <TrainingPanel
        title={t('agents.latest_training')}
        message={metrics ? undefined : t('agents.no_training_metrics')}
        details={
          metrics
            ? [
                { label: t('agents.training_round'), value: metrics.roundId },
                { label: t('agents.training_schema'), value: metrics.schemaVersion },
                {
                  label: t('agents.training_timestamp'),
                  value: formatDate(metrics.timestamp),
                },
              ]
            : []
        }
        values={
          metrics
            ? [
                { label: t('agents.train_loss'), value: metrics.trainLoss },
                { label: t('agents.val_loss'), value: metrics.valLoss },
                { label: t('agents.baseline_loss'), value: metrics.baselineLoss },
                { label: t('agents.training_mae'), value: metrics.mae },
                { label: t('agents.training_rmse'), value: metrics.rmse },
              ]
            : []
        }
      />
    </Stack>
  )
}

function TrainingPanel({
  title,
  message,
  details,
  values,
}: {
  title: string
  message?: string
  details: { label: string; value: string | number }[]
  values: { label: string; value?: number }[]
}) {
  const { i18n } = useTranslation()
  const formatMetric = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumSignificantDigits: 5,
  })
  return (
    <Paper
      variant="outlined"
      sx={{ p: { xs: 2, sm: 2.5 }, bgcolor: 'var(--panel)' }}
    >
      <Stack spacing={2}>
        <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {details.length > 0 && (
          <Stack
            component="dl"
            direction="row"
            spacing={2}
            useFlexGap
            sx={{ m: 0, flexWrap: 'wrap' }}
          >
            {details.map(({ label, value }) => (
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
        )}
        {message && (
          <Typography variant="body2" color="text.secondary">
            {message}
          </Typography>
        )}
        {values.length > 0 && (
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
        )}
      </Stack>
    </Paper>
  )
}

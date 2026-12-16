import { Box, Paper, Stack, Tooltip, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../utils/format'
import { localTrainingStatistics } from '../localTrainingStatistics'
import type { AgentTrainingMetrics, LocalTrainingMetrics, RoadNode } from '../types'

const missingValue = '--'

type TrainingValue = {
  label: string
  value?: number | null
  unit?: 'km/h'
  hint?: string
}

export function AgentStatistics({
  metrics,
  localMetrics,
  nodes,
}: {
  metrics?: AgentTrainingMetrics | null
  localMetrics?: LocalTrainingMetrics | null
  nodes: readonly RoadNode[]
}) {
  const { t, i18n } = useTranslation()
  const local = localTrainingStatistics(localMetrics)
  const freeFlowSpeeds = nodes
    .map(({ freeFlowSpeed }) => freeFlowSpeed)
    .filter((speed): speed is number =>
      typeof speed === 'number' && Number.isFinite(speed) && speed > 0,
    )
  const meanFreeFlowSpeed = freeFlowSpeeds.length
    ? freeFlowSpeeds.reduce((sum, speed) => sum + speed / freeFlowSpeeds.length, 0)
    : undefined
  const formatRatio = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumFractionDigits: 4,
  })

  function federatedSpeedError(label: string, ratio?: number | null): TrainingValue {
    if (ratio == null) return { label }
    if (metrics?.schemaVersion === 'lstm-v1-speed-zscore') {
      return { label, value: ratio, unit: 'km/h' }
    }
    const ratioText = formatRatio.format(ratio)
    return {
      label,
      value: meanFreeFlowSpeed === undefined ? null : ratio * meanFreeFlowSpeed,
      unit: 'km/h',
      hint: t(meanFreeFlowSpeed === undefined
        ? 'agents.speed_error_no_free_flow'
        : 'agents.speed_error_ratio', { ratio: ratioText }),
    }
  }
  return (
    <Stack spacing={2}>
      <TrainingPanel
        title={t('agents.latest_local_training')}
        message={local.message ? t(local.message) : undefined}
        details={[{
          label: t('agents.local_training_timestamp'),
          value: localMetrics?.trainedAt ? formatDate(localMetrics.trainedAt) : undefined,
        }]}
        values={local.values.map((metric) => ({ ...metric, label: t(metric.label) }))}
      />
      <TrainingPanel
        title={t('agents.latest_training')}
        details={[
          { label: t('agents.training_round'), value: metrics?.roundId },
          { label: t('agents.training_schema'), value: metrics?.schemaVersion },
          {
            label: t('agents.training_timestamp'),
            value: metrics?.timestamp ? formatDate(metrics.timestamp) : undefined,
          },
        ]}
        values={[
          { label: t('agents.train_loss'), value: metrics?.trainLoss },
          { label: t('agents.baseline_loss'), value: metrics?.baselineLoss },
          federatedSpeedError(t('agents.training_mae'), metrics?.mae),
          federatedSpeedError(t('agents.training_rmse'), metrics?.rmse),
          ...(metrics?.valLoss == null
            ? []
            : [{ label: t('agents.val_loss'), value: metrics.valLoss }]),
        ]}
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
  details: { label: string; value?: string | number | null }[]
  values: TrainingValue[]
}) {
  const { i18n } = useTranslation()
  const formatMetric = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumSignificantDigits: 5,
  })
  const formatSpeed = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'unit',
    unit: 'kilometer-per-hour',
    unitDisplay: 'short',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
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
                color={value == null ? 'text.secondary' : undefined}
                sx={{ m: 0, fontWeight: 600 }}
              >
                {value ?? missingValue}
              </Typography>
            </Box>
          ))}
        </Stack>
        {message && (
          <Typography variant="caption" color="text.secondary">
            {message}
          </Typography>
        )}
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
          {values.map(({ label, value, unit, hint }) => {
            const formatted = value == null
              ? missingValue
              : (unit ? formatSpeed : formatMetric).format(value)
            return (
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
                  color={value == null ? 'text.secondary' : undefined}
                  sx={{ m: 0, fontVariantNumeric: 'tabular-nums' }}
                >
                  {hint ? (
                    <Tooltip title={hint} describeChild>
                      <span tabIndex={0}>{formatted}</span>
                    </Tooltip>
                  ) : formatted}
                </Typography>
              </Paper>
            )
          })}
        </Box>
      </Stack>
    </Paper>
  )
}

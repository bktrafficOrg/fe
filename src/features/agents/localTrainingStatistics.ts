import type { LocalTrainingMetrics } from './types'

export function localTrainingStatistics(metrics?: LocalTrainingMetrics | null) {
  const completed = metrics?.status === 'completed' ? metrics : undefined
  return {
    message: metrics?.status === 'skipped' ? 'agents.local_training_skipped' : undefined,
    values: [
      { label: 'agents.train_loss', value: completed?.trainLoss },
      ...(completed?.valLoss == null
        ? []
        : [{ label: 'agents.val_loss', value: completed.valLoss }]),
      { label: 'agents.local_training_mae', value: completed?.mae, unit: 'km/h' as const },
      { label: 'agents.local_training_rmse', value: completed?.rmse, unit: 'km/h' as const },
      { label: 'agents.local_training_epochs_metric', value: completed?.epochs },
      { label: 'agents.local_training_buckets', value: completed?.samplesCount },
    ],
  }
}

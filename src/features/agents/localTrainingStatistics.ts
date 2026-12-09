import type { LocalTrainingMetrics } from './types'

export function localTrainingStatistics(metrics?: LocalTrainingMetrics | null) {
  if (!metrics) return { message: 'agents.no_local_training', values: [] }
  if (metrics.status === 'skipped') {
    return { message: 'agents.local_training_skipped', values: [] }
  }

  return {
    values: [
      { label: 'agents.train_loss', value: metrics.trainLoss },
      ...(metrics.valLoss === undefined
        ? []
        : [{ label: 'agents.val_loss', value: metrics.valLoss }]),
      { label: 'agents.local_training_mae', value: metrics.mae },
      { label: 'agents.local_training_rmse', value: metrics.rmse },
      { label: 'agents.local_training_epochs_metric', value: metrics.epochs },
      { label: 'agents.local_training_buckets', value: metrics.samplesCount },
    ],
  }
}

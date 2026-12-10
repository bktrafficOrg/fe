import assert from 'node:assert/strict'
import { test } from 'node:test'
import { localTrainingStatistics } from '../src/features/agents/localTrainingStatistics.ts'

const run = { trainedAt: '2026-12-10T03:00:00Z', baseModelVersion: 'fl-r2' }
const completed = {
  ...run, status: 'completed', epochs: 5, samplesCount: 96,
  trainLoss: 0.2, mae: 0, rmse: 2,
}

test('shows completed regression metrics, including zero values and optional validation loss', () => {
  const values = (metrics) => Object.fromEntries(
    localTrainingStatistics(metrics).values.map(({ label, value }) => [label, value]),
  )
  assert.deepEqual(values(completed), {
    'agents.train_loss': 0.2,
    'agents.local_training_mae': 0,
    'agents.local_training_rmse': 2,
    'agents.local_training_epochs_metric': 5,
    'agents.local_training_buckets': 96,
  })
  assert.equal(values({ ...completed, valLoss: 0 })['agents.val_loss'], 0)
})

test('keeps all five metric cards for empty and skipped runs', () => {
  const empty = localTrainingStatistics(null)
  const skipped = localTrainingStatistics({ ...run, status: 'skipped', epochs: 0, samplesCount: 0 })
  assert.equal(skipped.message, 'agents.local_training_skipped')
  assert.deepEqual(skipped.values, empty.values)
  assert.deepEqual(empty.values.map(({ label }) => label), [
    'agents.train_loss',
    'agents.local_training_mae',
    'agents.local_training_rmse',
    'agents.local_training_epochs_metric',
    'agents.local_training_buckets',
  ])
  assert.ok(empty.values.every(({ value }) => value === undefined))
})

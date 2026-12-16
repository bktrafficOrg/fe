import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  forecastHorizons,
  forecastTargetTime,
  horizonsForModel,
  observedBucketStart,
  timeHorizonOptions,
  trafficRequest,
} from '../src/features/map/forecastHorizons.ts'

test('requests future forecasts on the Edge Agent quarter-hour grid', () => {
  const now = Date.parse('2026-12-09T03:14:59Z')
  assert.deepEqual(timeHorizonOptions, [0, 15, 30, 60, 90])
  assert.deepEqual(forecastHorizons, [15, 30, 60, 90])
  assert.deepEqual(
    forecastHorizons.map((minutes) => new Date(forecastTargetTime(now, minutes)).toISOString()),
    ['03:15', '03:30', '04:00', '04:30'].map((time) => `2026-12-09T${time}:00.000Z`),
  )
  assert.equal(forecastTargetTime(Date.parse('2026-12-09T03:15:00Z'), 15),
    Date.parse('2026-12-09T03:30:00Z'))
})

test('Now stays on the same real bucket for all 900-second window', () => {
  const bucketStart = Date.parse('2026-12-09T03:15:00Z')
  assert.equal(observedBucketStart(bucketStart - 1), Date.parse('2026-12-09T03:00:00Z'))
  assert.equal(observedBucketStart(bucketStart), bucketStart)
  assert.equal(observedBucketStart(bucketStart + 899_999), bucketStart)
  assert.equal(observedBucketStart(bucketStart + 900_000), Date.parse('2026-12-09T03:30:00Z'))
  assert.equal(forecastTargetTime(bucketStart + 100, 0), bucketStart)
})

test('separates real Now requests from predicted horizon requests', () => {
  assert.deepEqual(trafficRequest(true, 123), { endpoint: '/map/now', params: { modelId: 'gcn-lstm-v2' } })
  assert.deepEqual(trafficRequest(false, 123), {
    endpoint: '/map/forecast',
    params: { modelId: 'gcn-lstm-v2', timestamp: 123 },
  })
})

test('routes V1 observations and forecasts explicitly and uses its five-minute horizons', () => {
  const now = Date.parse('2026-12-09T03:12:00Z')
  const model = 'lstm-v1'
  assert.deepEqual(horizonsForModel(model), [5, 15, 30, 60])
  const target = forecastTargetTime(now, 5, model)
  assert.equal(target, Date.parse('2026-12-09T03:15:00Z'))
  assert.deepEqual(trafficRequest(false, target, model), {
    endpoint: '/map/forecast',
    params: { modelId: model, timestamp: target },
  })
  assert.deepEqual(trafficRequest(true, now, model), {
    endpoint: '/map/now',
    params: { modelId: model },
  })
})

test('V1 +5 selects the next future boundary even in the bucket grace minute', () => {
  const boundary = Date.parse('2026-12-09T03:10:00Z')
  for (const [offset, nextOffset] of [
    [-1, 0], [0, 300_000], [30_000, 300_000], [59_999, 300_000],
    [60_000, 300_000], [299_999, 300_000], [300_000, 600_000],
  ]) {
    assert.equal(forecastTargetTime(boundary + offset, 5, 'lstm-v1'), boundary + nextOffset)
  }
})

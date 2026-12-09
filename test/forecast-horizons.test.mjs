import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  forecastHorizons,
  forecastTargetTime,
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
  assert.deepEqual(trafficRequest(true, 123), { endpoint: '/map/now', params: undefined })
  assert.deepEqual(trafficRequest(false, 123), {
    endpoint: '/map/forecast',
    params: { timestamp: 123 },
  })
})

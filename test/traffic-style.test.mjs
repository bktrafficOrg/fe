import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  trafficColors,
  trafficLineStyle,
} from '../src/features/map/traffic-style.ts'

test('uses a distinct color for each level and a thicker line for jams', () => {
  const styles = Object.keys(trafficColors).map((level) =>
    trafficLineStyle(level, false, false),
  )
  assert.equal(new Set(styles.map(({ color }) => color)).size, styles.length)
  assert.ok(
    trafficLineStyle('jam', false, false).weight >
      trafficLineStyle('congested', false, false).weight,
  )
  assert.equal(trafficLineStyle('no_data', false, false).color, '#828991')
})

test('fades stale forecasts and dashes disputed forecasts independently', () => {
  const fresh = trafficLineStyle('slow', false, false)
  assert.ok(trafficLineStyle('slow', true, false).opacity < fresh.opacity)
  assert.equal(trafficLineStyle('slow', true, true).dashArray, '10 7')
  assert.equal(fresh.dashArray, undefined)
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validCron } from '../src/features/fl/validCron.ts'

test('accepts five-field local training schedules', () => {
  for (const expression of ['0 3 * * *', '15 4 * * mon-fri', '0,30 3-6 last jan 0']) {
    assert.equal(validCron(expression), true, expression)
  }
})

test('rejects invalid fields, ranges, and steps', () => {
  for (const expression of ['0 3 * *', '60 3 * * *', '0 3 * jan/2 *', '*/0 3 * * *', '0 20-3 * * *']) {
    assert.equal(validCron(expression), false, expression)
  }
})

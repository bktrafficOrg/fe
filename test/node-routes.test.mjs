import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseNodeRoutes } from '../src/features/agents/utils/parseNodeRoutes.ts'

const path = [
  [10.771, 106.657],
  [10.772, 106.658],
]

test('reads either JSON name and preserves the segment and optional speed', () => {
  const parse = (fields) =>
    parseNodeRoutes(JSON.stringify({ path, ...fields }), 'fallback.json')
  assert.deepEqual(parse({ name: ' North Road ', freeFlowSpeed: 42.5 }), [
    { path, nodeName: 'North Road', freeFlowSpeed: 42.5 },
  ])
  assert.deepEqual(parse({ nodeName: 'South Road', name: 'Old name' }), [
    { path, nodeName: 'South Road' },
  ])
})

test('supports existing coordinate arrays and batch paths with filename suggestions', () => {
  const coordinates = path.map(([lat, lng]) => ({ lat, lng }))
  assert.deepEqual(parseNodeRoutes(JSON.stringify(coordinates), 'North.JSON'), [
    { path, nodeName: 'North' },
  ])
  assert.deepEqual(
    parseNodeRoutes(
      JSON.stringify({ paths: [path, coordinates] }),
      'Routes.json',
    ),
    [
      { path, nodeName: 'Routes 1' },
      { path, nodeName: 'Routes 2' },
    ],
  )
})

test('requires a segment with distinct, valid coordinates', () => {
  assert.throws(() => parseNodeRoutes(JSON.stringify([path[0], path[0]])))
  assert.throws(() =>
    parseNodeRoutes(JSON.stringify({ path: [path[0], [100, 0]] })),
  )
})

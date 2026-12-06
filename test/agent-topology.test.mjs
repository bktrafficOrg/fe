import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createAgentTopology } from '../src/features/agents/utils/agentTopology.ts'

const first = 'b92c1e80-4a12-4f9b-92cb-67da4bd2b457'
const second = '06119617-0644-4fd0-b863-28b25fdeec71'
const third = 'df13bcf8-76bd-44d1-8ac1-7a2289db01dc'
const fourth = '1a807fd9-0f62-47ba-bcda-e3bf2911b748'

test('uses registration order and exports each directed edge using local indexes', () => {
  assert.deepEqual(
    createAgentTopology(
      [first, second, third, fourth],
      [
        { source: first, target: second },
        { source: second, target: first },
        { source: second, target: third },
      ],
    ),
    {
      nodes: { '0': first, '1': second, '2': third, '3': fourth },
      edge_index: [
        [0, 1, 1],
        [1, 0, 2],
      ],
    },
  )
})

test('keeps both edge rows when there are no connections to managed nodes', () => {
  assert.deepEqual(
    createAgentTopology([second], [{ source: second, target: first }]),
    { nodes: { '0': second }, edge_index: [[], []] },
  )
})

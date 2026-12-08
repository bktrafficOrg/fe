import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createAgentTopology,
  hasAgentConnected,
  needsAgentSetup,
  normalizeAgentTopology,
} from '../src/features/agents/utils/agentTopology.ts'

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
      new Map([
        [first, 'Ly Thuong Kiet'],
        [second, 'CMT8'],
      ]),
    ),
    {
      nodes: {
        0: { id: first, name: 'Ly Thuong Kiet' },
        1: { id: second, name: 'CMT8' },
        2: { id: third, name: '' },
        3: { id: fourth, name: '' },
      },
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
    { nodes: { 0: { id: second, name: '' } }, edge_index: [[], []] },
  )
})

test('keeps stored indexes and links when normalizing legacy or mixed nodes', () => {
  assert.deepEqual(
    normalizeAgentTopology({
      nodes: { 0: second, 1: { id: first, name: 'North' } },
      edge_index: [[1], [0]],
    }),
    {
      nodes: { 0: { id: second, name: '' }, 1: { id: first, name: 'North' } },
      edge_index: [[1], [0]],
    },
  )
})

test('drafts and unconfigured or never-seen active agents need setup', () => {
  const agent = {
    status: 'OFFLINE',
    nodeCount: 1,
    health: { lastSubmissionAt: null },
  }
  assert.equal(needsAgentSetup(agent), true)
  assert.equal(
    needsAgentSetup({ ...agent, status: 'ONLINE', nodeCount: 0 }),
    true,
  )
  assert.equal(needsAgentSetup({ ...agent, status: 'DRAFT' }), true)
  assert.equal(needsAgentSetup({ ...agent, status: 'PAUSED' }), false)
  assert.equal(
    needsAgentSetup({
      ...agent,
      health: { lastSubmissionAt: '2026-01-01T00:00:00Z' },
    }),
    false,
  )
})

test('a control-plane connection completes setup before prediction or FL admission', () => {
  for (const flMode of ['PRIVATE', 'PUBLIC']) {
    const agent = {
      status: 'OFFLINE',
      flMode,
      nodeCount: 1,
      setupCompleted: false,
      controlPlaneConnectedAt: '2026-12-01T00:00:00Z',
      health: { lastSubmissionAt: null },
    }
    assert.equal(hasAgentConnected(agent), true)
    assert.equal(needsAgentSetup(agent), false)
    assert.equal(
      needsAgentSetup({ ...agent, controlPlaneConnectedAt: null }),
      true,
    )
    assert.equal(
      needsAgentSetup({
        ...agent,
        controlPlaneConnectedAt: null,
        setupCompleted: true,
      }),
      false,
    )
  }
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AgentDeployment } from '../features/agents/components/AgentDeployment'
import { FLServerDeployment } from '../features/fl/FLServerDeployment'
import { useImageVersions } from '../hooks/useImageVersions'
import { flSchemaLabel, imageTagMatchesModel } from '../utils/trafficModels'

vi.mock('../hooks/useImageVersions', () => ({ useImageVersions: vi.fn() }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))

const repository = 'ghcr.io/bktrafficorg/bktraffic-server'

function useCatalog(...tags: string[]) {
  vi.mocked(useImageVersions).mockReturnValue({
    data: { repository, versions: tags.map((tag) => ({ tag, label: tag, isLatest: false, publishedAt: null })) },
    loading: false,
    failed: false,
    refresh: vi.fn(),
  })
}

describe('FL Server deployment', () => {
  it.each([
    ['lstm-v1', 'v1.0.0'],
    ['v1', 'v2.0.0'],
    [undefined, 'v2.0.0'],
  ])('copies the first matching image for schema %s', (schemaVersion, expectedTag) => {
    useCatalog('v4.0.0', 'v3.0.0', 'legacy', 'v1.0.0', 'v2.0.0', 'latest', 'v1', 'v2')
    const markup = renderToStaticMarkup(<FLServerDeployment serverId="server" schemaVersion={schemaVersion} />)

    expect(markup).toContain(`${repository}:${expectedTag}`)
    expect(markup).not.toContain(`${repository}:legacy`)
  })

  it('shows no install command when the catalog only has images for the other model', () => {
    useCatalog('v1', 'v1.0.0', 'v1-release', 'v3.0.0', 'v4.0.0', 'legacy')
    const markup = renderToStaticMarkup(<FLServerDeployment serverId="server" schemaVersion="v1" />)

    expect(markup).not.toContain('docker run')
    expect(markup).toContain('agents.deploy_no_model_versions')
  })

  it('uses the same tag rules for Edge Agent deployment', () => {
    useCatalog('v4.0.0', 'v3.0.0', 'legacy', 'v1.0.0', 'v2.0.0', 'latest')
    const markup = renderToStaticMarkup(<AgentDeployment agentId="agent" modelId="gcn-lstm-v2" />)

    expect(markup).toContain(`${repository}:v2.0.0`)
  })

  it('shows readable FL schema labels and preserves unknown values', () => {
    expect(flSchemaLabel('lstm-v1')).toBe('LSTM V1')
    expect(flSchemaLabel('v1')).toBe('GCN–LSTM V2')
    expect(flSchemaLabel('future-schema')).toBe('future-schema')
  })
})

describe('model image tags', () => {
  it.each([
    ['v1', true, false],
    ['v1.0.0', true, false],
    ['v1-1.0.0', true, false],
    ['v1-sha-a1b2c3d', true, false],
    ['v2', false, true],
    ['v2.0.0', false, true],
    ['v2-1.0.0', false, true],
    ['v2-sha-a1b2c3d', false, true],
    ['latest', false, true],
    ['v3.0.0', false, false],
    ['v4.0.0', false, false],
    ['v10.0.0', false, false],
    ['v20.0.0', false, false],
    ['latest-test', false, false],
    ['legacy', false, false],
  ])('classifies %s by its explicit model prefix', (tag, v1, v2) => {
    expect(imageTagMatchesModel(tag, 'lstm-v1')).toBe(v1)
    expect(imageTagMatchesModel(tag, 'gcn-lstm-v2')).toBe(v2)
  })
})

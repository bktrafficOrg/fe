import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AgentDeployment } from '../features/agents/components/AgentDeployment'
import { FLServerDeployment } from '../features/fl/FLServerDeployment'
import { useImageVersions } from '../hooks/useImageVersions'
import { deploymentImageVersions, flSchemaLabel, imageTagMatchesModel } from '../utils/trafficModels'

vi.mock('../hooks/useImageVersions', () => ({ useImageVersions: vi.fn() }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))

const deploymentMode = vi.hoisted(() => ({ value: 'cli' }))
vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>()
  return {
    ...react,
    useState: (initial: unknown) => react.useState(initial === 'cli' ? deploymentMode.value : initial),
  }
})

const repository = 'ghcr.io/bktrafficorg/bktraffic-server'

function useCatalog(...tags: string[]) {
  vi.mocked(useImageVersions).mockReturnValue({
    data: { repository, versions: tags.map((tag) => ({ tag, label: `${tag} (18/12/2026)`, isLatest: false, publishedAt: null })) },
    loading: false,
    failed: false,
    refresh: vi.fn(),
  })
}

describe('FL Server deployment', () => {
  it.each([
    ['lstm-v1', 'v1'],
    ['v1', 'v2'],
    [undefined, 'v2'],
  ])('defaults to the matching major image for schema %s', (schemaVersion, expectedTag) => {
    useCatalog('v4.0.0', 'v3.0.0', 'legacy', 'v1.0.0', 'v2.0.0', 'latest', 'v1', 'v2')
    const markup = renderToStaticMarkup(<FLServerDeployment serverId="server" schemaVersion={schemaVersion} />)

    expect(markup).toContain(`${repository}:${expectedTag}&#x27;`)
    expect(markup).not.toContain('18/12/2026')
    expect(markup).not.toContain(`${repository}:legacy`)
  })

  it.each(['cli', 'compose'])('uses the v1 default in Docker %s output', (mode) => {
    useCatalog('v1.12.0', 'v1-sha-e87d842', 'latest', 'v1', 'v2')
    deploymentMode.value = mode
    try {
      const markup = renderToStaticMarkup(<FLServerDeployment serverId="server" schemaVersion="lstm-v1" />)
      const command = mode === 'compose' ? `image: &quot;${repository}:v1&quot;` : `&#x27;${repository}:v1&#x27;`
      expect(markup).toContain(command)
    } finally {
      deploymentMode.value = 'cli'
    }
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

describe('deployment image versions', () => {
  it('sorts clean tags with the major first and keeps prerelease tags after the stable version', () => {
    const catalog = [
      'v1.2.0', 'v1-sha-e87d842', 'v1.10.0-rc.1', 'v1-noise-with-sha-a',
      'v1.10.0', 'latest', 'v1', 'v2.50.0', 'v1.3', 'v1.10.0-rc.2',
    ].map((tag) => ({ tag, publishedAt: tag.endsWith('rc.1') ? '2026-12-18' : null }))
    const { versions, defaultTag } = deploymentImageVersions(catalog, 'lstm-v1')
    expect(versions.map(({ tag }) => tag)).toEqual([
      'v1', 'v1.10.0', 'v1.10.0-rc.1', 'v1.10.0-rc.2', 'v1.3', 'v1.2.0',
    ])
    expect(defaultTag).toBe('v1')
  })

  it('defaults to the highest clean version when a compatible major tag is absent', () => {
    const catalog = ['latest', 'v1', 'v2.2.0', 'v2.10.0'].map((tag) => ({ tag, publishedAt: null }))
    const { versions, defaultTag } = deploymentImageVersions(catalog, 'gcn-lstm-v2')
    expect(versions.map(({ tag }) => tag)).toEqual(['v2.10.0', 'v2.2.0'])
    expect(defaultTag).toBe('v2.10.0')
  })

  it('offers compatible original tags for manual selection when no clean tag exists', () => {
    const catalog = ['latest', 'v2-sha-e87d842', 'v1'].map((tag) => ({ tag, publishedAt: null }))
    expect(deploymentImageVersions(catalog, 'gcn-lstm-v2')).toEqual({ versions: catalog.slice(0, 2), defaultTag: '' })
  })
})

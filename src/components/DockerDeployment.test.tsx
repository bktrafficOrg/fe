import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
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
    ['lstm-v1', 'v1-release'],
    ['v1', 'v2-release'],
    [undefined, 'v2-release'],
  ])('copies the first matching image for schema %s', (schemaVersion, expectedTag) => {
    useCatalog('legacy', 'v1-release', 'v2-release', 'latest', 'v1', 'v2')
    const markup = renderToStaticMarkup(<FLServerDeployment serverId="server" schemaVersion={schemaVersion} />)

    expect(markup).toContain(`${repository}:${expectedTag}`)
    expect(markup).not.toContain(`${repository}:legacy`)
  })

  it('shows no install command when the catalog only has images for the other model', () => {
    useCatalog('v1', 'v1-release', 'legacy')
    const markup = renderToStaticMarkup(<FLServerDeployment serverId="server" schemaVersion="v1" />)

    expect(markup).not.toContain('docker run')
    expect(markup).toContain('agents.deploy_no_model_versions')
  })

  it('accepts latest for FL Server V2 and keeps legacy tags available to Edge Agent V2', () => {
    expect(imageTagMatchesModel('latest', 'gcn-lstm-v2', 'server')).toBe(true)
    expect(imageTagMatchesModel('v2', 'gcn-lstm-v2', 'server')).toBe(true)
    expect(imageTagMatchesModel('latest', 'lstm-v1', 'server')).toBe(false)
    expect(imageTagMatchesModel('v1.2.0', 'gcn-lstm-v2', 'agent')).toBe(true)
  })

  it('shows readable FL schema labels and preserves unknown values', () => {
    expect(flSchemaLabel('lstm-v1')).toBe('LSTM V1')
    expect(flSchemaLabel('v1')).toBe('GCN–LSTM V2')
    expect(flSchemaLabel('future-schema')).toBe('future-schema')
  })
})

import type { AgentModelId } from '../types'
import { DockerDeployment } from '../../../components/DockerDeployment'

const options = [
  ['LOCAL_INGEST_PORT', '8080', 'port'],
  ['TIMEZONE', 'Asia/Ho_Chi_Minh', 'timezone'],
  ['RAW_RETENTION_DAYS', '3', 'raw_retention'],
  ['AGGREGATE_RETENTION_DAYS', '14', 'aggregate_retention'],
  ['METADATA_SYNC_SECONDS', '30', 'metadata'],
  ['TRAINING_POLL_SECONDS', '30', 'training'],
  ['LOCAL_TRAINING_EPOCHS', '5', 'local_training_epochs'],
  ['LOCAL_TRAINING_CRON', '0 3 * * *', 'local_training_cron'],
] as const

export function AgentDeployment({
  agentId,
  apiKey,
  modelId,
}: {
  agentId: string
  apiKey?: string
  modelId?: AgentModelId
}) {
  return (
    <DockerDeployment
      component="agent"
      model={modelId === 'lstm-v1' ? 'v1' : 'v2'}
      service="edge-agent"
      container="bktraffic-edge-agent"
      port="127.0.0.1:8080:8080"
      directory={modelId === 'lstm-v1' ? 'bktraffic-data-v1' : 'bktraffic-data'}
      mount="/app/data"
      credentials={{
        AGENT_ID: agentId,
        AGENT_API_KEY: apiKey ?? '<YOUR_API_KEY>',
        LOCAL_INGEST_HOST: '0.0.0.0',
      }}
      apiKey={apiKey}
      options={options}
    />
  )
}

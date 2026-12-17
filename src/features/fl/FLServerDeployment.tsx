import { useState } from 'react'
import { DockerDeployment } from '../../components/DockerDeployment'
import { modelIdForFLSchema } from '../../utils/trafficModels'
import type { AgentModelId } from '../agents/types'

const options = [
  ['GRPC_PORT', '50051', 'fl_grpc_port'],
  ['CHECKPOINT_DIR', '/app/checkpoints', 'fl_checkpoints'],
  ['CONFIG_POLL_SECONDS', '30', 'fl_config_poll'],
] as const

export function FLServerDeployment({
  serverId,
  apiKey,
  schemaVersion,
}: {
  serverId: string
  apiKey?: string
  schemaVersion?: string
}) {
  const [selectedModel, setSelectedModel] = useState<AgentModelId>()
  const modelId = selectedModel ?? modelIdForFLSchema(schemaVersion) ?? 'gcn-lstm-v2'
  return (
    <DockerDeployment
      component="server"
      service="fl-server"
      container="bktraffic-fl-server"
      port="50051:50051"
      directory="bktraffic-fl-checkpoints"
      mount="/app/checkpoints"
      credentials={{
        FL_SERVER_ID: serverId,
        FL_SERVER_API_KEY: apiKey ?? '<YOUR_API_KEY>',
      }}
      apiKey={apiKey}
      modelId={modelId}
      onModelChange={setSelectedModel}
      options={options}
      useHostGateway
      prompt="fl.deploy_paste"
    />
  )
}

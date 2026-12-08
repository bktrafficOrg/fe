import { DockerDeployment } from '../../components/DockerDeployment'

const options = [
  ['GRPC_PORT', '50051', 'fl_grpc_port'],
  ['CHECKPOINT_DIR', '/app/checkpoints', 'fl_checkpoints'],
  ['CONFIG_POLL_SECONDS', '30', 'fl_config_poll'],
] as const

export function FLServerDeployment({
  serverId,
  apiKey,
}: {
  serverId: string
  apiKey?: string
}) {
  return (
    <DockerDeployment
      tags={import.meta.env.VITE_FL_SERVER_TAGS}
      image={
        import.meta.env.VITE_FL_SERVER_IMAGE ||
        'ghcr.io/bktrafficorg/bktraffic-fl-server'
      }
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
      options={options}
      useHostGateway
      prompt="fl.deploy_paste"
    />
  )
}

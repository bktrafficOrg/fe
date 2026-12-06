import { useEffect, useState } from 'react'
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined'
import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { api } from '../../../services/http'
import type { AgentCredentials, AgentStatus, DraftTopology } from '../types'
import { createAgentTopology } from '../utils/agentTopology'

export type CreatedAgent = AgentCredentials & {
  managedNodes: string[]
  connections: DraftTopology['connections']
}

export function StepDeploy({
  credentials,
  onDone,
}: {
  credentials: CreatedAgent
  onDone: () => void
}) {
  const { t } = useTranslation()
  const { agentId, apiKey } = credentials
  const [connected, setConnected] = useState(false)
  const [checkFailed, setCheckFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let inFlight = false
    async function checkConnection() {
      if (inFlight) return
      inFlight = true
      try {
        const agent = await api<{ status: AgentStatus | 'WAITING_FOR_DATA' }>(
          `/agents/${encodeURIComponent(agentId)}/status`,
          'GET',
          undefined,
          {
            signal: controller.signal,
          },
        )
        if (controller.signal.aborted) return
        setCheckFailed(false)
        if (agent.status === 'ONLINE') {
          window.clearInterval(timer)
          setConnected(true)
        }
      } catch {
        if (!controller.signal.aborted) setCheckFailed(true)
      } finally {
        inFlight = false
      }
    }
    const timer = window.setInterval(() => void checkConnection(), 3000)
    void checkConnection()
    return () => {
      controller.abort()
      window.clearInterval(timer)
    }
  }, [agentId])

  function downloadTopology() {
    const topology = createAgentTopology(
      credentials.managedNodes,
      credentials.connections,
    )
    const href = URL.createObjectURL(
      new Blob([JSON.stringify(topology, null, 2) + '\n'], {
        type: 'application/json',
      }),
    )
    const link = document.createElement('a')
    link.href = href
    link.download = 'topology.json'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  return (
    <Stack spacing={2}>
      <Alert severity="warning">{t('ui.this_key_is_shown_only_once')}</Alert>
      <Box>
        <Typography component="h2" variant="h6">
          {t('agents.wizard_deploy')}
        </Typography>
        <Typography color="text.secondary" variant="body2">
          {t('agents.wizard_docker_hint')}
        </Typography>
      </Box>
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 1.5,
          borderRadius: 1,
          bgcolor: 'action.hover',
          overflowX: 'auto',
          userSelect: 'all',
        }}
      >
        {`docker run -d --name bktraffic-agent --env SERVER_URL="${window.location.origin}" --env AGENT_ID=${agentId} --env API_KEY=${apiKey} bktraffic/edge-agent:latest`}
      </Box>
      <Button
        size="small"
        variant="outlined"
        startIcon={<DownloadOutlined />}
        onClick={downloadTopology}
        sx={{ alignSelf: 'flex-start' }}
      >
        {t('agents.wizard_download')}
      </Button>
      <Alert
        severity={connected ? 'success' : 'warning'}
        icon={
          connected ? (
            <CheckCircleOutlined />
          ) : (
            <CircularProgress size={20} color="inherit" />
          )
        }
        role="status"
      >
        {t(
          connected
            ? 'agents.wizard_connected'
            : checkFailed
              ? 'agents.wizard_check_failed'
              : 'agents.wizard_waiting',
        )}
      </Alert>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        {!connected && (
          <Button size="small" onClick={onDone}>
            {t('agents.wizard_finish_later')}
          </Button>
        )}
        <Button
          size="small"
          variant="contained"
          disabled={!connected}
          onClick={onDone}
        >
          {t('agents.wizard_done')}
        </Button>
      </Stack>
    </Stack>
  )
}

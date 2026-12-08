import { useEffect, useState } from 'react'
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined'
import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { api } from '../../../services/http'
import type {
  Agent,
  AgentCredentials,
  DraftTopology,
  StoredAgentTopology,
} from '../types'
import { downloadAgentTopology, hasAgentConnected } from '../utils/agentTopology'
import { CopyButton } from '../../../components/CopyButton'
import { Confirm } from '../../../components/ui'
import { useAction } from '../../../utils/forms'

export type CreatedAgent = AgentCredentials & {
  managedNodes: string[]
  connections: DraftTopology['connections']
  topology?: StoredAgentTopology
}

const credentialFieldSx = {
  flex: 1,
  minWidth: 0,
  '& input': { fontFamily: 'monospace' },
} as const

export function StepDeploy({
  agentId,
  apiKey,
  onKeyChange,
  topology,
  onBack,
  onDone,
}: {
  agentId: string
  apiKey?: string
  onKeyChange: (apiKey: string) => void
  topology?: StoredAgentTopology
  onBack: () => void
  onDone: () => void
}) {
  const { t } = useTranslation()
  const rotate = useAction()
  const [connected, setConnected] = useState(false)
  const [checkFailed, setCheckFailed] = useState(false)
  const dockerCommand = [
    'docker run -d --name bktraffic-agent --network host',
    '--volume "$PWD/config:/app/config:ro" --volume "$PWD/data:/app/data"',
    `--env NESTJS_BASE_URL="${window.location.origin}" --env AGENT_ID=${agentId}`,
    `--env AGENT_API_KEY="${apiKey ?? '<YOUR_API_KEY>'}" bktraffic/edge-agent:latest`,
  ].join(' \\\n  ')

  useEffect(() => {
    const controller = new AbortController()
    let inFlight = false
    async function checkConnection() {
      if (inFlight) return
      inFlight = true
      try {
        const agent = await api<Agent>(
          `/agents/${encodeURIComponent(agentId)}`,
          'GET',
          undefined,
          {
            signal: controller.signal,
          },
        )
        if (controller.signal.aborted) return
        setCheckFailed(false)
        if (agent.setupCompleted || hasAgentConnected(agent)) {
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

  return (
    <Stack spacing={2}>
      {apiKey && (
        <Alert severity="warning">{t('ui.this_key_is_shown_only_once')}</Alert>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2 }}>
        <TextField
          label={t('ui.agent_id')}
          value={agentId}
          size="small"
          sx={credentialFieldSx}
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <CopyButton label={t('ui.copy_agent_id')} value={agentId} />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField
          label={t('agents.wizard_agent_key')}
          value={apiKey ?? ''}
          placeholder={t('agents.wizard_key_unavailable')}
          size="small"
          sx={credentialFieldSx}
          slotProps={{
            inputLabel: { shrink: true },
            input: {
              readOnly: true,
              endAdornment: apiKey && (
                <InputAdornment position="end">
                  <CopyButton label={t('ui.copy_key')} value={apiKey} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Stack>
      {rotate.error && <Alert severity="error">{rotate.error}</Alert>}
      <Box>
        <Typography component="h2" variant="h6">
          {t('agents.wizard_deploy')}
        </Typography>
        <Typography color="text.secondary" variant="body2">
          {t('agents.wizard_docker_hint')}
        </Typography>
      </Box>
      {!apiKey && (
        <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="body2">
            {t('agents.wizard_resume_key')}
          </Typography>
          <Confirm
            title={t('agents.rotate_this_api_key')}
            confirmLabel={t('agents.rotate_api_key')}
            disabled={rotate.busy}
            onConfirm={() =>
              rotate.run(async () => {
                const credentials = await api<AgentCredentials>(
                  `/agents/${encodeURIComponent(agentId)}/rotate-key`,
                  'POST',
                )
                onKeyChange(credentials.apiKey)
              })
            }
          >
            {t('agents.the_current_key_will_stop_working')}
          </Confirm>
        </Stack>
      )}
      <Stack
        direction="row"
        sx={{
          p: 1.5,
          borderRadius: 1,
          bgcolor: 'action.hover',
          alignItems: 'flex-start',
          gap: 1,
        }}
      >
        <Box
          component="pre"
          sx={{
            m: 0,
            flex: 1,
            minWidth: 0,
            overflowX: 'auto',
            userSelect: 'all',
          }}
        >
          {dockerCommand}
        </Box>
        <CopyButton
          label={t('agents.wizard_copy_command')}
          value={dockerCommand}
        />
      </Stack>
      <Button
        size="small"
        variant="outlined"
        startIcon={<DownloadOutlined />}
        disabled={!topology}
        onClick={() => topology && downloadAgentTopology(topology)}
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
          <>
            <Button size="small" onClick={onBack}>
              {t('agents.wizard_topology')}
            </Button>
            <Button size="small" onClick={onDone}>
              {t('agents.wizard_finish_later')}
            </Button>
          </>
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

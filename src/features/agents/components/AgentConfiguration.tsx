import { useState } from 'react'
import {
  Alert,
  Button,
  Divider,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { CopyButton } from '../../../components/CopyButton'
import { Confirm } from '../../../components/ui'
import { api } from '../../../services/http'
import { useAction } from '../../../utils/forms'
import type { Agent, AgentCredentials, AgentFlMode } from '../types'
import { AgentDeployment } from './AgentDeployment'
import { AgentModeSelector } from './AgentModeSelector'

const credentialFieldSx = { '& input': { fontFamily: 'monospace' } }

export function AgentConfiguration({
  agent,
  onChanged,
}: {
  agent: Agent
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const [apiKey, setApiKey] = useState<string>()
  const [selectedMode, setSelectedMode] = useState<AgentFlMode>()
  const rotation = useAction()
  const save = useAction()
  const endpoint = `/agents/${encodeURIComponent(agent.agentId)}`
  const currentMode = agent.flMode ?? 'PUBLIC'
  const mode = selectedMode ?? currentMode
  const canRotate =
    agent.nodeCount > 0 &&
    agent.status !== 'DRAFT' &&
    agent.status !== 'REVOKED'

  return (
    <Paper component="section" variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
        <Typography component="h2" variant="h6">
          {t('agents.credentials_settings')}
        </Typography>
        <TextField
          fullWidth
          size="small"
          label={t('ui.agent_id')}
          value={agent.agentId}
          sx={credentialFieldSx}
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <CopyButton
                    label={t('ui.copy_agent_id')}
                    value={agent.agentId}
                  />
                </InputAdornment>
              ),
            },
          }}
        />
        {apiKey && (
          <Alert severity="warning">
            {t('ui.this_key_is_shown_only_once')}
          </Alert>
        )}
        <TextField
          fullWidth
          size="small"
          label={t('agents.wizard_agent_key')}
          value={apiKey ?? 'bktraffic_agent_••••••••••••••••'}
          sx={credentialFieldSx}
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: apiKey && (
                <InputAdornment position="end">
                  <CopyButton
                    key={apiKey}
                    label={t('ui.copy_key')}
                    value={apiKey}
                  />
                </InputAdornment>
              ),
            },
          }}
        />
        {rotation.error && <Alert severity="error">{rotation.error}</Alert>}
        <Stack direction="row" spacing={1}>
          <Confirm
            title={t('agents.rotate_this_api_key')}
            confirmLabel={t('agents.regenerate_key')}
            disabled={!canRotate || rotation.busy}
            onConfirm={() =>
              rotation.run(async () => {
                const credentials = await api<AgentCredentials>(
                  `${endpoint}/rotate-key`,
                  'POST',
                )
                setApiKey(credentials.apiKey)
              })
            }
          >
            {t('agents.the_current_key_will_stop_working')}
          </Confirm>
          {apiKey && (
            <Button size="small" onClick={() => setApiKey(undefined)}>
              {t('agents.hide_key')}
            </Button>
          )}
        </Stack>
        <Divider flexItem />
        <AgentDeployment agentId={agent.agentId} apiKey={apiKey} />
        <Divider flexItem />
        <AgentModeSelector
          value={mode}
          onChange={setSelectedMode}
          disabled={save.busy || agent.status === 'REVOKED'}
        />
        {save.error && <Alert severity="error">{save.error}</Alert>}
        {save.success && <Alert severity="success">{save.success}</Alert>}
        <Button
          size="small"
          variant="contained"
          loading={save.busy}
          disabled={mode === currentMode || agent.status === 'REVOKED'}
          onClick={() =>
            void save.run(async () => {
              await api(`${endpoint}/config`, 'PATCH', { flMode: mode })
              setSelectedMode(undefined)
              onChanged()
            }, t('agents.fl_mode_saved'))
          }
        >
          {t('agents.save_changes')}
        </Button>
      </Stack>
    </Paper>
  )
}

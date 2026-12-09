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
import { CronScheduleBuilder } from '../../fl/CronScheduleBuilder'
import { validCron } from '../../fl/validCron'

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
        <Divider flexItem />
        <LocalTrainingSettings
          key={JSON.stringify([agent.agentId, agent.localTrainingEpochs, agent.localTrainingCron])}
          agent={agent}
          onChanged={onChanged}
        />
      </Stack>
    </Paper>
  )
}

function LocalTrainingSettings({ agent, onChanged }: { agent: Agent; onChanged: () => void }) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<{ epochs?: string; cron?: string }>({})
  const [saved, setSaved] = useState<{ localTrainingEpochs: number; localTrainingCron: string }>()
  const action = useAction()
  const currentEpochs = saved?.localTrainingEpochs ?? agent.localTrainingEpochs ?? 5
  const currentCron = saved?.localTrainingCron ?? agent.localTrainingCron ?? '0 3 * * *'
  const epochs = draft.epochs ?? String(currentEpochs)
  const cron = draft.cron ?? currentCron
  const parsedEpochs = Number(epochs)
  const validEpochs = /^\d+$/.test(epochs) && Number.isSafeInteger(parsedEpochs) && parsedEpochs >= 1
  const cronIsValid = validCron(cron)
  const disabled = action.busy || agent.status === 'REVOKED'

  return (
    <form
      style={{ width: '100%' }}
      onSubmit={(event) => {
        event.preventDefault()
        if (disabled || !validEpochs || !cronIsValid) return
        void action.run(async () => {
          const config = await api<NonNullable<typeof saved>>(
            `/agents/${encodeURIComponent(agent.agentId)}/config`,
            'PATCH',
            { localTrainingEpochs: parsedEpochs, localTrainingCron: cron.trim() },
          )
          setSaved(config)
          setDraft({})
          onChanged()
        }, t('agents.local_training_saved'))
      }}
    >
      <Stack spacing={1.5}>
        <Typography component="h2" variant="h6">{t('agents.local_training')}</Typography>
        <TextField
          label={t('agents.local_training_epochs')}
          type="number"
          size="small"
          value={epochs}
          disabled={disabled}
          slotProps={{ htmlInput: { min: 1, step: 1 } }}
          onChange={(event) => setDraft({ ...draft, epochs: event.target.value })}
          error={!validEpochs}
          helperText={!validEpochs && t('fl.positive_int')}
        />
        <Typography component="h3" variant="subtitle2">{t('agents.local_training_schedule')}</Typography>
        <CronScheduleBuilder
          value={cron}
          timeZone="Asia/Ho_Chi_Minh"
          onChange={(value) => setDraft({ ...draft, cron: value })}
          onBlur={() => undefined}
          disabled={disabled}
          error={cronIsValid ? undefined : t('fl.cron_error')}
        />
        <Typography variant="caption" color="text.secondary">
          {t('agents.local_training_timezone')} {t('agents.deploy_local_training_cron')}
        </Typography>
        {action.error && <Alert severity="error">{action.error}</Alert>}
        {action.success && <Alert severity="success">{action.success}</Alert>}
        <Button
          type="submit"
          size="small"
          variant="contained"
          sx={{ alignSelf: 'flex-start' }}
          loading={action.busy}
          disabled={disabled || !validEpochs || !cronIsValid ||
            (parsedEpochs === currentEpochs && cron.trim() === currentCron)}
        >
          {t('agents.save_changes')}
        </Button>
      </Stack>
    </form>
  )
}

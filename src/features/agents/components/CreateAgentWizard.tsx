import { useRef, useState } from 'react'
import ArrowBack from '@mui/icons-material/ArrowBack'
import {
  Alert,
  Button,
  Divider,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useResource } from '../../../hooks/useApi'
import { api, ApiError } from '../../../services/http'
import { useAction } from '../../../utils/forms'
import type { Agent, AgentFlMode, DraftTopology } from '../types'
import {
  createAgentTopology,
  needsAgentSetup,
  normalizeAgentTopology,
} from '../utils/agentTopology'
import { StepTopology } from './StepTopology'
import { StepDeploy, type CreatedAgent } from './StepDeploy'
import { AgentModeSelector } from './AgentModeSelector'

const agentList = '/console/agents'
const actionSx = { borderRadius: 1 } as const

export default function CreateAgentWizard({
  navigate,
  quotaFull,
  onCreated,
}: {
  navigate: (path: string) => void
  quotaFull: boolean
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const theme = useTheme()
  const narrow = useMediaQuery(theme.breakpoints.down('sm'))
  const [resumeId] = useState(() => {
    const query = new URLSearchParams(window.location.search)
    return query.get('resume') ?? query.get('draft')
  })
  const [agentId, setAgentId] = useState(resumeId)
  const [step, setActiveStep] = useState<number>()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [savedMode, setSavedMode] = useState<AgentFlMode>()
  const [selectedMode, setSelectedMode] = useState<AgentFlMode>()
  const [activated, setActivated] = useState(false)
  const [apiKey, setApiKey] = useState<string>()
  const [saving, setSaving] = useState(false)
  const mutationRunning = useRef(false)
  const action = useAction()
  const endpoint = agentId ? '/agents/' + encodeURIComponent(agentId) : null
  const resume = useResource<Agent>(
    resumeId ? '/agents/' + encodeURIComponent(resumeId) : null,
  )
  const persistedMode = savedMode ?? resume.data?.flMode ?? 'PUBLIC'
  const flMode = selectedMode ?? persistedMode
  const setupAvailable =
    !resumeId || (resume.data && needsAgentSetup(resume.data))
  const isDraft = !activated && (!resumeId || resume.data?.status === 'DRAFT')
  const activeStep =
    step ?? (resumeId ? (!isDraft && resume.data?.nodeCount ? 2 : 1) : 0)
  const topology = useResource<DraftTopology>(
    setupAvailable && endpoint ? endpoint + '/nodes' : null,
  )
  const nodeNames = new Map(
    topology.data?.nodes.map(({ nodeId, name }) => [
      nodeId,
      name === nodeId ? '' : name,
    ]),
  )
  const downloadTopology =
    topology.data &&
    (topology.data.topology
      ? normalizeAgentTopology(topology.data.topology, nodeNames)
      : createAgentTopology(
          topology.data.nodes.map(({ nodeId }) => nodeId),
          topology.data.connections,
          nodeNames,
        ))
  const busy = saving || action.busy
  const finish = () => navigate(agentList)

  function createDraft() {
    if (endpoint) {
      if (flMode === persistedMode) {
        setActiveStep(1)
        return
      }
      void action.run(async () => {
        await api(endpoint + '/config', 'PATCH', { flMode })
        setSavedMode(flMode)
        setActiveStep(1)
      })
      return
    }
    if (quotaFull || !name.trim()) return
    void action.run(async () => {
      try {
        const draft = await api<{ agentId: string }>('/agents', 'POST', {
          name: name.trim(),
          ...(description.trim() && { description: description.trim() }),
          flMode,
        })
        setAgentId(draft.agentId)
        setSavedMode(flMode)
        setActiveStep(1)
        onCreated()
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          throw new Error(t('agents.wizard_duplicate_name'))
        }
        throw error
      }
    })
  }

  async function saveTopology(
    path: string,
    method: 'POST' | 'DELETE',
    data?: unknown,
  ) {
    if (!endpoint || mutationRunning.current) return
    mutationRunning.current = true
    setSaving(true)
    try {
      const result = await api<{ apiKey?: string } | undefined>(
        path,
        method,
        data,
      )
      if (result?.apiKey) setApiKey(result.apiKey)
      topology.reload()
    } finally {
      mutationRunning.current = false
      setSaving(false)
    }
  }

  function activate() {
    if (
      !endpoint ||
      topology.loading ||
      !topology.data?.nodes.length ||
      mutationRunning.current
    )
      return
    if (!isDraft) {
      setActiveStep(2)
      return
    }
    void action.run(async () => {
      const result = await api<CreatedAgent>(endpoint + '/status', 'PUT', {
        status: 'WAITING_FOR_DATA',
      })
      if (!result?.agentId || !result.apiKey)
        throw new Error(t('agents.the_server_did_not_confirm_the'))
      setActivated(true)
      setApiKey(result.apiKey)
      setActiveStep(2)
      topology.reload()
      onCreated()
    })
  }

  function cancel() {
    if (!endpoint || !isDraft) {
      finish()
      return
    }
    void action.run(async () => {
      try {
        await api(endpoint, 'DELETE')
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) throw error
      }
      onCreated()
      finish()
    })
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 860, mx: 'auto' }}>
      <Button
        size="small"
        startIcon={<ArrowBack />}
        color="inherit"
        onClick={finish}
        disabled={busy}
        sx={{ ...actionSx, alignSelf: 'flex-start' }}
      >
        {t('agents.wizard_back_to_agents')}
      </Button>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        {t('agents.wizard_title')}
      </Typography>
      <Stepper
        activeStep={activeStep}
        orientation={narrow ? 'vertical' : 'horizontal'}
        sx={(theme) => ({
          '& .MuiStepIcon-root': {
            color: 'grey.300',
            '& .MuiStepIcon-text': { fill: theme.palette.grey[800] },
            '&.Mui-active': {
              color: 'grey.700',
              '& .MuiStepIcon-text': { fill: theme.palette.common.white },
            },
            '&.Mui-completed': {
              color:
                theme.palette.mode === 'dark' ? 'primary.dark' : 'primary.main',
              // MUI's completed icon uses a cutout for the checkmark.
              backgroundImage: `radial-gradient(circle closest-side, ${theme.palette.common.white} 75%, transparent 75%)`,
            },
          },
          '& .MuiStepLabel-label': {
            color: 'text.secondary',
            '&.Mui-active': { color: 'text.primary', fontWeight: 600 },
            '&.Mui-completed': { color: 'text.primary' },
          },
          '& .MuiStepConnector-line': {
            borderColor: theme.palette.mode === 'dark' ? 'grey.600' : 'grey.400',
          },
          '& .MuiStepConnector-root.Mui-completed .MuiStepConnector-line': {
            borderColor:
              theme.palette.mode === 'dark' ? 'primary.dark' : 'primary.main',
          },
        })}
      >
        {['basic', 'topology', 'deploy'].map((step) => (
          <Step key={step}>
            <StepLabel>{t(`agents.wizard_${step}`)}</StepLabel>
          </Step>
        ))}
      </Stepper>
      {quotaFull && !agentId && (
        <Alert
          severity="warning"
          action={
            <Button
              size="small"
              color="inherit"
              disabled={busy}
              onClick={() => navigate('/console/billing')}
            >
              {t('agents.view_plans')}
            </Button>
          }
        >
          {t('agents.wizard_quota_full')}
        </Alert>
      )}
      {resumeId && !setupAvailable && (
        <Alert severity={resume.loading ? 'info' : 'error'}>
          {resume.loading
            ? t('console.loading_page')
            : resume.error || t('agents.wizard_setup_unavailable')}
        </Alert>
      )}
      {setupAvailable && (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack spacing={2} useFlexGap>
            {action.error && <Alert severity="error">{action.error}</Alert>}
            {activeStep > 0 && resume.data?.name && (
              <Typography component="h2" variant="h6">
                {resume.data.name}
              </Typography>
            )}
            {activeStep === 0 && (
              <Stack
                component="form"
                id="agent-basics"
                spacing={2}
                onSubmit={(event) => {
                  event.preventDefault()
                  createDraft()
                }}
              >
                <TextField
                  size="small"
                  required
                  autoFocus
                  label={t('agents.wizard_name')}
                  value={resume.data?.name ?? name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={!!agentId || busy}
                  slotProps={{ htmlInput: { maxLength: 100 } }}
                />
                <TextField
                  size="small"
                  multiline
                  minRows={3}
                  label={t('agents.wizard_description')}
                  value={resume.data?.description ?? description}
                  onChange={(event) => setDescription(event.target.value)}
                  disabled={!!agentId || busy}
                  slotProps={{ htmlInput: { maxLength: 500 } }}
                />
                <AgentModeSelector
                  value={flMode}
                  onChange={setSelectedMode}
                  disabled={busy}
                />
              </Stack>
            )}
            {activeStep === 1 && (
              <>
                {topology.error && (
                  <Alert
                    severity="error"
                    action={
                      <Button
                        size="small"
                        color="inherit"
                        onClick={topology.reload}
                      >
                        {t('common.refresh')}
                      </Button>
                    }
                  >
                    {topology.error}
                  </Alert>
                )}
                {topology.data ? (
                  <StepTopology
                    nodes={topology.data.nodes}
                    connections={topology.data.connections}
                    disabled={busy || topology.loading || !!topology.error}
                    onAddNode={({ nodeName, ...route }) =>
                      isDraft
                        ? saveTopology(endpoint + '/nodes', 'POST', {
                            ...route,
                            name: nodeName,
                          })
                        : saveTopology(endpoint + '/routes', 'POST', {
                            ...route,
                            nodeName,
                          })
                    }
                    onRemoveNode={async (nodeId) => {
                      await saveTopology(
                        (isDraft ? endpoint : `/topology${endpoint}`) +
                          '/nodes/' +
                          encodeURIComponent(nodeId),
                        'DELETE',
                      )
                      if (!isDraft && topology.data?.nodes.length === 1)
                        setApiKey(undefined)
                    }}
                    onAddConnection={(edge) =>
                      saveTopology(endpoint + '/connections', 'POST', edge)
                    }
                    onRemoveConnection={(edge) =>
                      saveTopology(endpoint + '/connections', 'DELETE', edge)
                    }
                  />
                ) : (
                  topology.loading && (
                    <Typography role="status">
                      {t('console.loading_page')}
                    </Typography>
                  )
                )}
              </>
            )}
            {activeStep === 2 && agentId && (
              <>
                {topology.error && (
                  <Alert severity="error">{topology.error}</Alert>
                )}
                <StepDeploy
                  agentId={agentId}
                  apiKey={apiKey}
                  onKeyChange={setApiKey}
                  topology={downloadTopology}
                  onBack={() => setActiveStep(1)}
                  onDone={finish}
                />
              </>
            )}
            {activeStep === 1 && <Divider sx={{ my: 1 }} />}
            {activeStep < 2 && (
              <Stack
                direction="row"
                spacing={1}
                useFlexGap
                sx={{
                  justifyContent: activeStep === 1 ? 'flex-start' : 'flex-end',
                }}
              >
                <Button
                  size="small"
                  disabled={busy}
                  onClick={cancel}
                  sx={actionSx}
                >
                  {t(
                    isDraft
                      ? 'agents.wizard_cancel'
                      : 'agents.wizard_finish_later',
                  )}
                </Button>
                {activeStep === 1 && (
                  <Button
                    size="small"
                    disabled={busy}
                    onClick={() => setActiveStep(0)}
                    sx={actionSx}
                  >
                    {t('agents.wizard_back')}
                  </Button>
                )}
                <Button
                  size="small"
                  variant="contained"
                  loading={action.busy}
                  sx={activeStep === 1 ? { ...actionSx, ml: 'auto' } : actionSx}
                  type={activeStep === 0 ? 'submit' : 'button'}
                  form={activeStep === 0 ? 'agent-basics' : undefined}
                  disabled={
                    busy ||
                    (activeStep === 0
                      ? !agentId && (quotaFull || !name.trim())
                      : topology.loading ||
                        !!topology.error ||
                        !topology.data?.nodes.length)
                  }
                  onClick={activeStep === 1 ? activate : undefined}
                >
                  {t('agents.wizard_next')}
                </Button>
              </Stack>
            )}
          </Stack>
        </Paper>
      )}
    </Stack>
  )
}

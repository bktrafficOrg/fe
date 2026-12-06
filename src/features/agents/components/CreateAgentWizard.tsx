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
import type { Agent, DraftTopology } from '../types'
import { StepTopology } from './StepTopology'
import { StepDeploy, type CreatedAgent } from './StepDeploy'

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
  const [resumeId] = useState(() =>
    new URLSearchParams(window.location.search).get('draft'),
  )
  const [agentId, setAgentId] = useState(resumeId)
  const [activeStep, setActiveStep] = useState(resumeId ? 1 : 0)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [credentials, setCredentials] = useState<CreatedAgent | null>(null)
  const [saving, setSaving] = useState(false)
  const mutationRunning = useRef(false)
  const action = useAction()
  const endpoint = agentId ? '/agents/' + encodeURIComponent(agentId) : null
  const resume = useResource<Agent>(
    resumeId ? '/agents/' + encodeURIComponent(resumeId) : null,
  )
  const draftConfirmed = !resumeId || resume.data?.status === 'DRAFT'
  const topology = useResource<DraftTopology>(
    activeStep === 1 && draftConfirmed && endpoint ? endpoint + '/nodes' : null,
  )
  const busy = saving || action.busy
  const finish = () => navigate(agentList)

  function createDraft() {
    if (agentId) {
      setActiveStep(1)
      return
    }
    if (quotaFull || !name.trim()) return
    void action.run(async () => {
      try {
        const draft = await api<{ agentId: string }>('/agents', 'POST', {
          name: name.trim(),
          ...(description.trim() && { description: description.trim() }),
        })
        setAgentId(draft.agentId)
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
      await api(endpoint + path, method, await data)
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
    void action.run(async () => {
      const result = await api<CreatedAgent>(endpoint + '/status', 'PUT', {
        status: 'WAITING_FOR_DATA',
      })
      if (!result?.agentId || !result.apiKey)
        throw new Error(t('agents.the_server_did_not_confirm_the'))
      setCredentials(result)
      setActiveStep(2)
      onCreated()
    })
  }

  function cancel() {
    if (!endpoint) {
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
      {resumeId && !draftConfirmed && (
        <Alert severity={resume.loading ? 'info' : 'error'}>
          {resume.loading
            ? t('console.loading_page')
            : resume.error || t('agents.wizard_draft_unavailable')}
        </Alert>
      )}
      {draftConfirmed && (
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack spacing={2} useFlexGap>
            {action.error && <Alert severity="error">{action.error}</Alert>}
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
                    onAddNode={(path, name) =>
                      saveTopology(
                        '/nodes',
                        'POST',
                        Promise.resolve(path).then((resolved) => ({
                          path: resolved,
                          name,
                        })),
                      )
                    }
                    onRemoveNode={(nodeId) =>
                      saveTopology(
                        '/nodes/' + encodeURIComponent(nodeId),
                        'DELETE',
                      )
                    }
                    onAddConnection={(edge) =>
                      saveTopology('/connections', 'POST', edge)
                    }
                    onRemoveConnection={(edge) =>
                      saveTopology('/connections', 'DELETE', edge)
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
            {activeStep === 2 && credentials && (
              <StepDeploy credentials={credentials} onDone={finish} />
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
                  {t('agents.wizard_cancel')}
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

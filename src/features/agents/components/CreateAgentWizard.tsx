import { useRef, useState } from 'react'
import ArrowBack from '@mui/icons-material/ArrowBack'
import {
  Alert,
  Button,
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
import { api } from '../../../services/http'
import { useAction } from '../../../utils/forms'
import { StepTopology } from './StepTopology'
import type { DraftConnection, DraftNode } from './StepTopology'
import { StepDeploy } from './StepDeploy'
import type { CreatedAgent } from './StepDeploy'

const agentList = '/console/agents'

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
  const [activeStep, setActiveStep] = useState(0)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [nodes, setNodes] = useState<DraftNode[]>([])
  const [connections, setConnections] = useState<DraftConnection[]>([])
  const [uploading, setUploading] = useState(false)
  const [credentials, setCredentials] = useState<CreatedAgent | null>(null)
  const nextNodeId = useRef(0)
  const create = useAction()
  const finish = () => navigate(agentList)

  function provision() {
    if (quotaFull || uploading || !nodes.length) return
    const indexById = new Map(nodes.map((node, index) => [node.id, index]))
    void create.run(async () => {
      const result = await api<CreatedAgent>('/agents', 'POST', {
        name: name.trim(),
        ...(description.trim() && { description: description.trim() }),
        paths: nodes.map(({ path }) => path),
        connections: connections.map(({ source, target }) => ({
          source: indexById.get(source),
          target: indexById.get(target),
        })),
      })
      if (!result?.agentId || !result.apiKey || !result.managedNodes?.length) {
        throw new Error(t('agents.the_server_did_not_confirm_the'))
      }
      setCredentials(result)
      setActiveStep(2)
      onCreated()
    })
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 860, mx: 'auto' }}>
      <Button
        size="small"
        startIcon={<ArrowBack />}
        color="inherit"
        onClick={finish}
        disabled={create.busy}
        sx={{ alignSelf: 'flex-start' }}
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
      {quotaFull && !credentials && (
        <Alert
          severity="warning"
          action={
            <Button
              size="small"
              color="inherit"
              disabled={create.busy}
              onClick={() => navigate('/console/billing')}
            >
              {t('agents.view_plans')}
            </Button>
          }
        >
          {t('agents.wizard_quota_full')}
        </Alert>
      )}
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 } }}>
        {activeStep === 0 && (
          <Stack
            component="form"
            spacing={2}
            onSubmit={(event) => {
              event.preventDefault()
              if (name.trim()) setActiveStep(1)
            }}
          >
            <TextField
              size="small"
              required
              autoFocus
              label={t('agents.wizard_name')}
              value={name}
              onChange={(event) => setName(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <TextField
              size="small"
              multiline
              minRows={3}
              label={t('agents.wizard_description')}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
            <Button
              size="small"
              variant="contained"
              type="submit"
              disabled={!name.trim()}
              sx={{ alignSelf: 'flex-end' }}
            >
              {t('agents.wizard_next')}
            </Button>
          </Stack>
        )}
        {activeStep === 1 && (
          <Stack spacing={2}>
            <StepTopology
              nodes={nodes}
              connections={connections}
              disabled={create.busy}
              uploading={uploading}
              onUploading={setUploading}
              onAddNode={(path) => {
                const id = nextNodeId.current++
                setNodes((current) => [...current, { id, path }])
              }}
              onRemoveNode={(id) => {
                setNodes((current) => current.filter((node) => node.id !== id))
                setConnections((current) =>
                  current.filter(
                    (edge) => edge.source !== id && edge.target !== id,
                  ),
                )
              }}
              onConnectionsChange={setConnections}
            />
            {create.error && <Alert severity="error">{create.error}</Alert>}
            <Stack
              direction="row"
              spacing={1}
              sx={{ justifyContent: 'flex-end' }}
            >
              <Button
                size="small"
                disabled={create.busy}
                onClick={() => setActiveStep(0)}
              >
                {t('agents.wizard_back')}
              </Button>
              <Button
                size="small"
                variant="contained"
                loading={create.busy}
                disabled={quotaFull || uploading || nodes.length === 0}
                onClick={provision}
              >
                {t('agents.wizard_next')}
              </Button>
            </Stack>
          </Stack>
        )}
        {activeStep === 2 && credentials && (
          <StepDeploy credentials={credentials} onDone={finish} />
        )}
      </Paper>
    </Stack>
  )
}

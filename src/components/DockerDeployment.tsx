import { useState } from 'react'
import Refresh from '@mui/icons-material/Refresh'
import ExpandMore from '@mui/icons-material/ExpandMore'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useImageVersions, type ImageComponent } from '../hooks/useImageVersions'
import type { AgentModelId } from '../features/agents/types'
import { imageTagMatchesModel, trafficModelLabels } from '../utils/trafficModels'
import { CopyButton } from './CopyButton'

type Mode = 'cli' | 'compose'
const backendOrigin = 'https://api.bktraffic.online'
const shell = (value: string) => "'" + value.replaceAll("'", "'\"'\"'") + "'"
const yaml = (value: string) => JSON.stringify(value.replace(/\$/g, () => '$$'))

export function DockerDeployment({
  component,
  service,
  container,
  port,
  directory,
  mount,
  credentials,
  apiKey,
  modelId,
  onModelChange,
  options,
  useHostGateway = false,
  prompt = 'agents.deploy_paste',
}: {
  component: ImageComponent
  service: string
  container: string
  port: string
  directory: string
  mount: string
  credentials: Record<string, string>
  apiKey?: string
  modelId: AgentModelId
  onModelChange?: (modelId: AgentModelId) => void
  options: readonly (readonly [string, string, string])[]
  useHostGateway?: boolean
  prompt?: string
}) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<Mode>('cli')
  const { data, loading, failed, refresh } = useImageVersions(component)
  const versions = (data?.versions ?? []).filter(({ tag }) => imageTagMatchesModel(tag, modelId, component))
  const [chosenTag, setChosenTag] = useState('')
  const selectedTag =
    versions.find(({ tag }) => tag === chosenTag)?.tag ?? versions[0]?.tag ?? ''
  const imageReference = `${data?.repository}:${selectedTag}`
  const backend = new URL(
    import.meta.env.VITE_BACKEND_URL ||
      import.meta.env.VITE_API_BASE_URL ||
      backendOrigin,
    backendOrigin,
  )
  const hostGateway =
    useHostGateway && ['localhost', '127.0.0.1'].includes(backend.hostname)
  if (hostGateway) backend.hostname = 'host.docker.internal'
  const baseUrl =
    backend.origin + backend.pathname.replace(/\/+$/, '').replace(/\/api$/, '')
  const backendVariable = component === 'agent' ? 'NESTJS_BASE_URL' : 'CONTROL_PLANE_URL'
  const environment = { ...credentials, [backendVariable]: baseUrl }
  const command =
    mode === 'cli'
      ? [
          `mkdir -p ${directory} && docker run -d`,
          `--name ${container}`,
          '--restart unless-stopped',
          '--user "$(id -u):$(id -g)"',
          `-p ${port}`,
          ...(hostGateway
            ? ['--add-host=host.docker.internal:host-gateway']
            : []),
          ...Object.entries(environment).map(
            ([key, value]) => `-e ${key}=${shell(value)}`,
          ),
          `-v "$(pwd)/${directory}:${mount}"`,
          shell(imageReference),
        ].join(' \\\n  ')
      : [
          `mkdir -p ${directory} && BKTRAFFIC_UID="$(id -u)" BKTRAFFIC_GID="$(id -g)" docker compose -f - up -d <<'BKTRAFFIC_COMPOSE'`,
          'services:',
          `  ${service}:`,
          `    image: ${yaml(imageReference)}`,
          `    container_name: ${container}`,
          '    restart: unless-stopped',
          '    user: "${BKTRAFFIC_UID}:${BKTRAFFIC_GID}"',
          '    ports:',
          `      - "${port}"`,
          ...(hostGateway
            ? ['    extra_hosts: ["host.docker.internal:host-gateway"]']
            : []),
          '    environment:',
          ...Object.entries(environment).map(
            ([key, value]) => `      ${key}: ${yaml(value)}`,
          ),
          '    volumes:',
          `      - ./${directory}:${mount}`,
          'BKTRAFFIC_COMPOSE',
        ].join('\n')

  return (
    <Stack spacing={1} sx={{ minWidth: 0, width: '100%' }}>
      <Typography component="h2" variant="h6">
        {t('agents.deployment_guide')}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {t(apiKey ? prompt : 'agents.deploy_placeholder')}
      </Typography>
      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        sx={{ alignItems: 'center', flexWrap: 'wrap' }}
      >
        {onModelChange && (
          <TextField
            select
            size="small"
            label={t('agents.wizard_model')}
            value={modelId}
            onChange={(event) => {
              setChosenTag('')
              onModelChange(event.target.value === 'lstm-v1' ? 'lstm-v1' : 'gcn-lstm-v2')
            }}
            sx={{ minWidth: 158 }}
          >
            <MenuItem value="lstm-v1">{trafficModelLabels['lstm-v1']}</MenuItem>
            <MenuItem value="gcn-lstm-v2">{trafficModelLabels['gcn-lstm-v2']}</MenuItem>
          </TextField>
        )}
        <ToggleButtonGroup
          exclusive
          value={mode}
          size="small"
          aria-label={t('agents.deployment_guide')}
          onChange={(_, next: Mode | null) => {
            if (next) setMode(next)
          }}
        >
          <ToggleButton value="cli">Docker CLI</ToggleButton>
          <ToggleButton value="compose">Docker Compose</ToggleButton>
        </ToggleButtonGroup>
        <TextField
          select
          size="small"
          label={t('agents.deploy_version')}
          value={selectedTag}
          disabled={loading || !versions.length}
          onChange={(event) => setChosenTag(event.target.value)}
          sx={{ minWidth: 104, maxWidth: 320 }}
        >
          {versions.map(({ tag, label }) => (
            <MenuItem key={tag} value={tag}>
              {label}
            </MenuItem>
          ))}
        </TextField>
        <Tooltip title={t('common.refresh')}>
          <span>
            <IconButton
              aria-label={t('common.refresh')}
              size="small"
              disabled={loading}
              onClick={refresh}
            >
              <Refresh fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        {selectedTag && (
          <Box sx={{ ml: 'auto' }}>
            <CopyButton
              key={`${mode}:${selectedTag}`}
              label={t('agents.wizard_copy_command')}
              value={command}
            />
          </Box>
        )}
      </Stack>
      {(failed || (!loading && data && !versions.length)) && (
        <Typography role="status" color="error" variant="body2">
          {failed
            ? t('agents.deploy_versions_error')
            : t('agents.deploy_no_model_versions', { model: trafficModelLabels[modelId] })}
        </Typography>
      )}
      {loading && !data && (
        <Typography role="status" variant="body2">
          {t('agents.deploy_versions_loading')}
        </Typography>
      )}
      {selectedTag && (
        <Box
          component="pre"
          sx={{
            m: 0,
            p: 1.5,
            minWidth: 0,
            overflowX: 'auto',
            userSelect: 'all',
            bgcolor: 'action.hover',
            borderRadius: 1,
          }}
        >
          {command}
        </Box>
      )}
      <Accordion variant="outlined" disableGutters>
        <AccordionSummary expandIcon={<ExpandMore />}>
          {t('agents.deploy_advanced')}
        </AccordionSummary>
        <AccordionDetails>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('agents.deploy_variable')}</TableCell>
                  <TableCell>{t('agents.deploy_default')}</TableCell>
                  <TableCell>{t('agents.deploy_description')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {options.map(([variable, value, description]) => (
                  <TableRow key={variable}>
                    <TableCell component="th" scope="row">
                      <code>{variable}</code>
                    </TableCell>
                    <TableCell>
                      <code>{value || t('agents.deploy_auto')}</code>
                    </TableCell>
                    <TableCell>{t(`agents.deploy_${description}`)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </AccordionDetails>
      </Accordion>
    </Stack>
  )
}

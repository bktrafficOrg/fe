import { useEffect, useState } from 'react'
import {
  Alert,
  Autocomplete,
  Button,
  createFilterOptions,
  FormControl,
  FormControlLabel,
  FormLabel,
  LinearProgress,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { ErrorNote } from '../../components/ui'
import { useResource } from '../../hooks/useApi'
import { message, useAction } from '../../utils/forms'
import { listAgents, patchFLConnection, serverApiPath } from './flApi'
import type { AccessPolicy, FLServerDetail } from './flApi'

type AgentOption = { agentId: string; name?: string }

const filterAgents = createFilterOptions<AgentOption>({
  stringify: ({ name, agentId }) => `${name ?? ''} ${agentId}`,
})

function validAddress(address: string) {
  if (!address) return true
  const port = /^(?:[a-z\d.-]+|\[[\da-f:.]+\]):(\d{1,5})$/i.exec(address)?.[1]
  return port !== undefined && Number(port) > 0 && Number(port) <= 65535 &&
    URL.canParse(`http://${address}`)
}

export function FLServerConnection({ serverId }: { serverId: string }) {
  const { t } = useTranslation()
  const detail = useResource<FLServerDetail>(serverApiPath(serverId))

  if (detail.loading) return <LinearProgress />
  if (!detail.data || detail.error) {
    return (
      <Stack spacing={1}>
        <ErrorNote error={detail.error} />
        <Button size="small" sx={{ alignSelf: 'flex-start' }} onClick={detail.reload}>
          {t('fl.retry')}
        </Button>
      </Stack>
    )
  }

  return <ConnectionForm detail={detail.data} />
}

function ConnectionForm({ detail }: { detail: FLServerDetail }) {
  const { t } = useTranslation()
  const action = useAction()
  const [address, setAddress] = useState(detail.grpcAddr ?? '')
  const [policy, setPolicy] = useState<AccessPolicy>(detail.accessPolicy)
  const [agentIds, setAgentIds] = useState(detail.whitelistedAgentIds)
  const [catalog, setCatalog] = useState<AgentOption[]>()
  const [catalogError, setCatalogError] = useState('')
  const [request, setRequest] = useState(0)
  const showWhitelist = policy === 'WHITELIST'

  useEffect(() => {
    if (!showWhitelist) return
    const controller = new AbortController()
    void listAgents(controller.signal).then(
      (agents) => {
        if (!controller.signal.aborted) {
          setCatalog(agents)
          setCatalogError('')
        }
      },
      (error) => {
        if (!controller.signal.aborted) setCatalogError(message(error))
      },
    )
    return () => controller.abort()
  }, [showWhitelist, request])

  const agents = new Map(catalog?.map((agent) => [agent.agentId, agent]))
  const selected = agentIds.map((agentId) => agents.get(agentId) ?? { agentId })
  for (const agent of selected) agents.set(agent.agentId, agent)
  const trimmedAddress = address.trim()
  const invalidAddress = !validAddress(trimmedAddress)

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack
        component="form"
        spacing={2}
        onSubmit={(event) => {
          event.preventDefault()
          if (invalidAddress) return
          void action.run(async () => {
            const saved = await patchFLConnection(detail.serverId, {
              grpcAddr: trimmedAddress || null,
              accessPolicy: policy,
              whitelistedAgentIds: agentIds,
            })
            setAddress(saved.grpcAddr ?? '')
            setPolicy(saved.accessPolicy)
            setAgentIds(saved.whitelistedAgentIds)
          }, t('fl.connection_saved'))
        }}
      >
        <TextField
          label={t('fl.grpc_address')}
          placeholder="host:port"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          disabled={action.busy}
          error={invalidAddress}
          helperText={t(invalidAddress ? 'fl.grpc_address_invalid' : 'fl.grpc_address_help')}
          sx={{ maxWidth: 500 }}
        />
        <FormControl disabled={action.busy}>
          <FormLabel id="fl-access-policy">{t('fl.access_policy')}</FormLabel>
          <RadioGroup
            aria-labelledby="fl-access-policy"
            value={policy}
            onChange={(_, value) => setPolicy(value === 'WHITELIST' ? 'WHITELIST' : 'ACCEPT_ALL')}
          >
            <FormControlLabel value="ACCEPT_ALL" control={<Radio />} label={t('fl.access_accept_all')} />
            <FormControlLabel value="WHITELIST" control={<Radio />} label={t('fl.access_whitelist')} />
          </RadioGroup>
        </FormControl>
        {showWhitelist && (
          <>
            <ErrorNote error={catalogError} />
            {catalogError && (
              <Button size="small" sx={{ alignSelf: 'flex-start' }} onClick={() => {
                setCatalogError('')
                setRequest((value) => value + 1)
              }}>
                {t('fl.retry')}
              </Button>
            )}
            <Autocomplete
              multiple
              filterSelectedOptions
              filterOptions={filterAgents}
              disabled={action.busy}
              loading={!catalog && !catalogError}
              options={[...agents.values()]}
              value={selected}
              getOptionKey={({ agentId }) => agentId}
              getOptionLabel={({ name, agentId }) => name ? `${name} (${agentId})` : agentId}
              isOptionEqualToValue={(option, value) => option.agentId === value.agentId}
              onChange={(_, values) => setAgentIds(values.map(({ agentId }) => agentId))}
              renderInput={(params) => <TextField {...params} label={t('fl.whitelisted_agents')} />}
              sx={{ maxWidth: 720 }}
            />
          </>
        )}
        <ErrorNote error={action.error} />
        {action.success && <Alert severity="success">{action.success}</Alert>}
        <Button
          type="submit"
          variant="contained"
          loading={action.busy}
          disabled={invalidAddress}
          sx={{ alignSelf: 'flex-start' }}
        >
          {t('fl.save_connection')}
        </Button>
      </Stack>
    </Paper>
  )
}

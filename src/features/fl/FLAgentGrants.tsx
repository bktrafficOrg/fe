import { useEffect, useState } from 'react'
import {
  Alert,
  Autocomplete,
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { ErrorNote } from '../../components/ui'
import { useResource } from '../../hooks/useApi'
import { api, cursor, type Page } from '../../services/http'
import { message, useAction } from '../../utils/forms'
import type { Agent } from '../agents/types'
import { grantFLAccess, revokeFLAccess, serverGrantsPath } from './flApi'

async function listAgents(signal: AbortSignal) {
  const agents: Agent[] = []
  let after: string | null = null
  do {
    const page: Page & { agents: Agent[] } = await api(
      cursor('/agents', after),
      'GET',
      undefined,
      { signal },
    )
    agents.push(...page.agents)
    after = page.nextCursor
  } while (after)
  return agents
}

export function FLAgentGrants({
  serverId,
  savedManual,
  disabled,
}: {
  serverId: string
  savedManual: boolean
  disabled: boolean
}) {
  const { t } = useTranslation()
  const grants = useResource<{ agentIds: string[] }>(serverGrantsPath(serverId))
  const [request, setRequest] = useState(0)
  const [catalog, setCatalog] = useState<{
    agents: Agent[]
    error: string
    request: number
  }>()
  const [selectedId, setSelectedId] = useState<string>()
  const action = useAction()

  useEffect(() => {
    const controller = new AbortController()
    void listAgents(controller.signal).then(
      (agents) => {
        if (!controller.signal.aborted)
          setCatalog({ agents, error: '', request })
      },
      (error) => {
        if (!controller.signal.aborted)
          setCatalog({ agents: [], error: message(error), request })
      },
    )
    return () => controller.abort()
  }, [request])

  const catalogLoading = catalog?.request !== request
  const grantedIds = grants.data?.agentIds ?? []
  const granted = new Set(grantedIds)
  const agentsById = new Map(
    catalog?.agents.map((agent) => [agent.agentId, agent]),
  )
  const candidates = (catalog?.agents ?? []).filter(
    ({ agentId, flMode }) =>
      (flMode ?? 'PUBLIC') === 'PUBLIC' && !granted.has(agentId),
  )
  const selected =
    candidates.find(({ agentId }) => agentId === selectedId) ?? null
  const canManage =
    savedManual && !disabled && !action.busy && !grants.loading && !grants.error

  return (
    <Paper component="section" variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={1.5}>
        <Typography component="h2" variant="h6">
          {t('fl.authorized_agents')}
        </Typography>
        {!savedManual && (
          <Alert severity="info">{t('fl.save_manual_first')}</Alert>
        )}
        <ErrorNote error={grants.error || catalog?.error || action.error} />
        {(grants.error || catalog?.error) && (
          <Button
            size="small"
            sx={{ alignSelf: 'flex-start' }}
            disabled={grants.loading || catalogLoading}
            onClick={() => {
              grants.reload()
              setRequest((value) => value + 1)
            }}
          >
            {t('fl.retry')}
          </Button>
        )}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <Autocomplete
            size="small"
            options={candidates}
            value={selected}
            loading={catalogLoading || grants.loading}
            disabled={!canManage || catalogLoading || Boolean(catalog?.error)}
            sx={{ width: '100%', maxWidth: 480 }}
            getOptionKey={(agent) => agent.agentId}
            getOptionLabel={(agent) => agent.name || agent.agentId}
            isOptionEqualToValue={(option, value) =>
              option.agentId === value.agentId
            }
            renderOption={({ key, ...props }, agent) => (
              <li key={key} {...props}>
                <ListItemText
                  primary={agent.name || agent.agentId}
                  secondary={agent.name ? agent.agentId : undefined}
                />
              </li>
            )}
            onChange={(_, agent) => setSelectedId(agent?.agentId)}
            noOptionsText={t('fl.no_eligible_agents')}
            renderInput={(params) => (
              <TextField {...params} label={t('fl.select_public_agent')} />
            )}
          />
          <Button
            variant="contained"
            size="small"
            sx={{ flexShrink: 0 }}
            disabled={
              !canManage ||
              !selected ||
              catalogLoading ||
              Boolean(catalog?.error)
            }
            onClick={() => {
              if (!selected) return
              void action.run(async () => {
                await grantFLAccess(serverId, selected.agentId)
                setSelectedId(undefined)
                grants.reload()
              })
            }}
          >
            {t('fl.grant_access')}
          </Button>
        </Stack>
        {grantedIds.length > 0 ? (
          <List dense disablePadding>
            {grantedIds.map((agentId) => (
              <ListItem key={agentId} disableGutters sx={{ gap: 1 }}>
                <ListItemText
                  sx={{ overflowWrap: 'anywhere' }}
                  primary={agentsById.get(agentId)?.name || agentId}
                />
                <Button
                  size="small"
                  color="error"
                  disabled={!canManage}
                  onClick={() =>
                    void action.run(async () => {
                      await revokeFLAccess(serverId, agentId)
                      grants.reload()
                    })
                  }
                >
                  {t('fl.revoke_access')}
                </Button>
              </ListItem>
            ))}
          </List>
        ) : (
          grants.data && (
            <Typography variant="body2" color="text.secondary">
              {t('fl.no_granted_agents')}
            </Typography>
          )
        )}
      </Stack>
    </Paper>
  )
}

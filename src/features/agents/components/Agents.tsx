import i18n from '../../../locales/i18n'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import Add from '@mui/icons-material/Add'
import DnsOutlined from '@mui/icons-material/DnsOutlined'
import HubOutlined from '@mui/icons-material/HubOutlined'
import MapOutlined from '@mui/icons-material/MapOutlined'
import PauseCircleOutline from '@mui/icons-material/PauseCircleOutlined'
import Route from '@mui/icons-material/Route'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { formatDate } from '../../../utils/format'
import { api } from '../../../services/http'
import type { Profile } from '../../auth/types'
import type {
  Agent,
  AgentCredentials,
  AgentStats,
  AgentTopology,
  RoadNode,
} from '../types'
import { useList, useResource } from '../../../hooks/useApi'
import { ConsoleStat } from '../../../components/ConsoleStat'
import {
  Badge,
  Confirm,
  CredentialsDialog,
  Empty,
  ErrorNote,
} from '../../../components/ui'
import { field, submitForm, useAction } from '../../../utils/forms'
import { NodeRegistrationModal } from './NodeRegistrationModal'

export function Agents({
  profile,
  navigate,
  stats,
  refreshStats,
}: {
  profile: Profile
  navigate: (path: string) => void
  stats?: AgentStats
  refreshStats: () => void
}) {
  const { t } = useTranslation()

  const quota = stats?.maxAgentsAllowed ?? profile.maxAgentsAllowed
  const list = useList<Agent>('/agents', 'agents', 'after', 30_000)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const enabled = list.items.filter((agent) =>
    ['ONLINE', 'OFFLINE'].includes(agent.status),
  ).length
  const paused = list.items.filter((agent) => agent.status === 'PAUSED').length
  const value = search.trim().toLowerCase()
  const shown = list.items.filter(
    (agent) =>
      (!filter || filter === agent.status) &&
      (!value ||
        agent.agentId.includes(value) ||
        agent.name?.toLowerCase().includes(value)),
  )

  return (
    <>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        sx={{
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 1.5,
          mb: 3,
        }}
      >
        <Stack spacing={0.5}>
          <Typography
            variant="overline"
            color="primary.main"
            sx={{ fontWeight: 700, lineHeight: 1.4 }}
          >
            {t('agents.device_operations')}
          </Typography>
          <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
            {t('agents.my_agents')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('agents.issue_keys_for_edge_devices_and')}
          </Typography>
        </Stack>
        <Button
          size="small"
          startIcon={<Add />}
          variant="contained"
          onClick={() => navigate('/console/agents/create')}
          sx={{ flexShrink: 0 }}
        >
          {t('agents.create_agent')}
        </Button>
      </Stack>
      <ErrorNote error={list.error} />
      {quota === 0 && (
        <Alert
          severity="info"
          className="notice"
          action={
            <Button size="small" onClick={() => navigate('/console/billing')}>
              {t('agents.view_plans')}
            </Button>
          }
        >
          {t('agents.choose_a_plan_to_get_an')}
        </Alert>
      )}
      <Box
        component="section"
        aria-label={
          list.next
            ? t('agents.statistics_for_loaded_agents')
            : t('agents.agent_statistics')
        }
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: { xs: 1, sm: 2 },
          mb: 2,
        }}
      >
        <ConsoleStat
          icon={<DnsOutlined />}
          label={t('common.agent_quota')}
          value={quota}
        />
        <ConsoleStat
          icon={<HubOutlined />}
          label={
            t('agents.allowed_to_connect') +
            (list.next ? t('agents.loaded') : '')
          }
          value={enabled}
        />
        <ConsoleStat
          icon={<PauseCircleOutline />}
          label={t('agents.paused') + (list.next ? t('agents.loaded') : '')}
          value={paused}
        />
      </Box>
      <Paper
        component="section"
        variant="outlined"
        aria-labelledby="agent-list-heading"
        sx={{
          p: { xs: 2, sm: 2.5 },
          bgcolor: 'var(--panel)',
          borderColor: 'var(--line)',
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            mb: 1.5,
          }}
        >
          <Typography
            component="h2"
            variant="h6"
            id="agent-list-heading"
            sx={{ fontWeight: 700 }}
          >
            {t('agents.agent_list')}
          </Typography>
          <Button
            size="small"
            onClick={() => {
              refreshStats()
              void list.reload()
            }}
            disabled={list.loading}
          >
            {t('common.refresh')}
          </Button>
        </Stack>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          useFlexGap
          sx={{ alignItems: 'center', gap: 1, mb: 2 }}
        >
          <TextField
            size="small"
            label={t('agents.search_agent_id')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ width: { xs: '100%', sm: 250 }, minWidth: 0 }}
          />
          <TextField
            select
            size="small"
            label={t('common.status')}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            sx={{ width: { xs: '100%', sm: 160 }, flexShrink: 0 }}
          >
            <MenuItem value="">{t('agents.all')}</MenuItem>
            <MenuItem value="ONLINE">{t('ui.routes_registered')}</MenuItem>
            <MenuItem value="OFFLINE">{t('ui.ready')}</MenuItem>
            <MenuItem value="DRAFT">{t('agents.wizard_draft')}</MenuItem>
            <MenuItem value="PAUSED">{t('ui.pause')}</MenuItem>
            <MenuItem value="REVOKED">{t('ui.revoked')}</MenuItem>
          </TextField>
        </Stack>
        {list.loading && list.items.length === 0 ? (
          <Typography
            role="status"
            variant="body2"
            color="text.secondary"
            sx={{ py: 2 }}
          >
            {t('agents.loading_agents')}
          </Typography>
        ) : shown.length > 0 ? (
          <div className="table-wrap">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('ui.agent_id')}</TableCell>

                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell>{t('agents.signal')}</TableCell>
                  <TableCell>{t('agents.nodes')}</TableCell>
                  <TableCell>
                    <span className="sr-only">{t('common.actions')}</span>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.map((agent) => (
                  <TableRow key={agent.agentId}>
                    <TableCell>
                      {agent.name && (
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {agent.name}
                        </Typography>
                      )}
                      <code
                        className={agent.name ? 'table-secondary' : undefined}
                      >
                        {agent.agentId}
                      </code>
                    </TableCell>
                    <TableCell>
                      <Badge status={agent.status} />
                    </TableCell>
                    <TableCell>
                      {agent.health ? (
                        <Badge status={agent.health.status} />
                      ) : (
                        '—'
                      )}
                      <span className="table-secondary">
                        {formatDate(
                          agent.health?.lastSubmissionAt ?? undefined,
                        )}
                      </span>
                    </TableCell>
                    <TableCell>{agent.nodeCount}</TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() =>
                          navigate(
                            agent.status === 'DRAFT'
                              ? `/console/agents/create?draft=${encodeURIComponent(agent.agentId)}`
                              : `/console/agents/${agent.agentId}`,
                          )
                        }
                      >
                        {t(
                          agent.status === 'DRAFT'
                            ? 'agents.wizard_continue_draft'
                            : 'agents.details',
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Empty
            sx={{
              '&.empty': {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                px: 0,
                py: { xs: 3, sm: 4 },
                typography: 'body2',
              },
            }}
            title={
              list.items.length
                ? t('agents.no_matching_agents')
                : t('agents.no_agents_yet')
            }
          >
            {list.items.length
              ? t('agents.try_another_search_or_status')
              : t('agents.new_agents_appear_here_after_provisioning')}
          </Empty>
        )}
        {list.next && (
          <Box sx={{ mt: 1.5 }}>
            <Button
              size="small"
              onClick={() => void list.more()}
              disabled={list.loading}
            >
              {t('agents.load_more_agents')}
            </Button>
          </Box>
        )}
      </Paper>
    </>
  )
}

function readRoutes(raw: string) {
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? { path: value } : value
  } catch {
    throw new Error(i18n.t('agents.enter_the_route_coordinates_as_valid'))
  }
}

function RouteField({
  disabled,
  onUpload,
}: {
  disabled: boolean
  onUpload: (file: File) => void
}) {
  const { t } = useTranslation()
  const fileInput = useRef<HTMLInputElement>(null)

  return (
    <>
      <input
        type="file"
        ref={fileInput}
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) onUpload(file)
        }}
      />
      <Button
        size="small"
        variant="text"
        startIcon={<UploadFileOutlined />}
        sx={{ borderRadius: 1, alignSelf: 'flex-start' }}
        disabled={disabled}
        onClick={() => fileInput.current?.click()}
      >
        {t('agents.wizard_upload_json')}
      </Button>
      <TextField
        name="route"
        label={t('agents.route_coordinates_json')}
        multiline
        minRows={5}
        placeholder='{"path":[[10.771,106.657],[10.772,106.658]]}'
        required
        disabled={disabled}
        fullWidth
      />
    </>
  )
}

function RoutePreview({ nodes }: { nodes: RoadNode[] }) {
  const { t } = useTranslation()

  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!ctx || !element) return
    const paths = nodes.flatMap((node) =>
      node.coordinates?.length ? [node.coordinates] : [],
    )
    const paint = () => {
      const width = element.clientWidth
      const height = element.clientHeight
      if (!width || !height) return
      const ratio = window.devicePixelRatio || 1
      element.width = width * ratio
      element.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.strokeStyle = '#eae4d9'
      ctx.lineWidth = 1
      for (let x = 0; x <= width; x += 24) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
        ctx.stroke()
      }
      for (let y = 0; y <= height; y += 24) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
        ctx.stroke()
      }
      if (!paths.length) return
      let south = Infinity,
        north = -Infinity,
        west = Infinity,
        east = -Infinity
      for (const path of paths)
        for (const [lat, lng] of path) {
          south = Math.min(south, lat)
          north = Math.max(north, lat)
          west = Math.min(west, lng)
          east = Math.max(east, lng)
        }
      const lngFactor = Math.max(
        0.001,
        Math.cos(((north + south) * Math.PI) / 360),
      )
      const scale = Math.min(
        (width - 48) / Math.max((east - west) * lngFactor, 0.000001),
        (height - 48) / Math.max(north - south, 0.000001),
      )
      const project = ([lat, lng]: [number, number]) =>
        [
          width / 2 + (lng - (east + west) / 2) * lngFactor * scale,
          height / 2 - (lat - (north + south) / 2) * scale,
        ] as const
      const colors = ['#ae481e', '#285f58', '#8e5a39', '#365782']
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      paths.forEach((path, index) => {
        ctx.strokeStyle = colors[index % colors.length]
        ctx.lineWidth = 2.8
        const [x, y] = project(path[0])
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (const point of path.slice(1)) ctx.lineTo(...project(point))
        ctx.stroke()
        ctx.fillStyle = colors[index % colors.length]
        ctx.beginPath()
        ctx.arc(x, y, 3.5, 0, Math.PI * 2)
        ctx.fill()
      })
    }
    const observer = new ResizeObserver(paint)
    observer.observe(element)
    paint()
    return () => observer.disconnect()
  }, [nodes])
  return (
    <div className="route-preview">
      <canvas
        ref={canvas}
        role="img"
        aria-label={t('agents.map_of_the_assigned_road_routes')}
      />
      {!nodes.some((node) => node.coordinates?.length) && (
        <div className="route-placeholder">
          <Route />
          <span>{t('agents.no_route_coordinates_to_show')}</span>
        </div>
      )}
    </div>
  )
}

export function AgentDetail({
  agentId,
  navigate,
  onChanged,
}: {
  agentId: string
  navigate: (path: string) => void
  onChanged: () => void
}) {
  const { t } = useTranslation()

  const endpoint = `/agents/${encodeURIComponent(agentId)}`
  const topology = `/topology${endpoint}`
  const agent = useResource<Agent>(endpoint, 30_000)
  const detail = useResource<AgentTopology>(topology)
  const action = useAction()
  const [agentKey, setAgentKey] = useState<AgentCredentials | null>(null)
  const [editor, setEditor] = useState<'map' | 'register' | 'replace' | null>(
    null,
  )
  const [expanded, setExpanded] = useState<string | null>(null)
  const [road, setRoad] = useState<RoadNode | null>(null)
  const roadAction = useAction()
  const dialog = useAction()
  const nodes = detail.data?.nodes ?? []
  const healthByNode = new Map(
    agent.data?.health?.nodes?.map((node) => [node.nodeId, node]),
  )
  const status = agent.data?.status
  const enabled = status === 'ONLINE' || status === 'OFFLINE'
  const mutable = Boolean(status && status !== 'REVOKED' && status !== 'DRAFT')
  const formEditor = editor === 'map' ? null : editor
  const titles = {
    register: t('agents.wizard_upload_json'),
    replace: t('agents.replace_node_list'),
  }

  function reload() {
    agent.reload()
    detail.reload()
    onChanged()
  }

  async function registerRoutes(payload: unknown) {
    const { agentId, apiKey } = await api<{ agentId: string; apiKey?: string }>(
      endpoint + '/routes',
      'POST',
      payload,
    )
    if (apiKey) setAgentKey({ agentId, apiKey })
  }

  return (
    <>
      <div className="page-head">
        <div>
          <Button
            size="small"
            onClick={() => navigate('/console/agents')}
            sx={{ p: 0, minWidth: 0, color: 'var(--accent)' }}
          >
            {t('agents.agents_agent_details')}
          </Button>
          <h1>{agent.data?.name ?? t('agents.agent_details')}</h1>
          {agent.data?.description && <p>{agent.data.description}</p>}
          <p>
            <code>{agentId}</code>
          </p>
        </div>
        <div className="action-row compact">
          {status && <Badge status={status} />}
          {agent.data?.health && <Badge status={agent.data.health.status} />}
        </div>
      </div>
      <ErrorNote error={action.error || agent.error || detail.error} />
      {action.success && (
        <Alert severity="success" className="notice">
          {action.success}
        </Alert>
      )}
      {!agent.data && agent.loading && (
        <p className="loading">{t('agents.loading_agents')}</p>
      )}
      {agent.data && (
        <>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>{t('agents.manage_agents')}</h2>
                <p>
                  {t('agents.last_data_received')}{' '}
                  {formatDate(agent.data.health?.lastSubmissionAt ?? undefined)}
                </p>
              </div>
            </div>
            <div className="action-row">
              {mutable && (
                <>
                  <Confirm
                    title={
                      enabled
                        ? t('agents.pause_this_agent')
                        : t('agents.resume_this_agent')
                    }
                    confirmLabel={
                      enabled ? t('ui.pause') : t('agents.resume_agent')
                    }
                    disabled={action.busy}
                    onConfirm={() =>
                      action.run(
                        async () => {
                          await api(endpoint + '/status', 'PUT', {
                            enabled: !enabled,
                          })
                          reload()
                        },
                        enabled
                          ? t('agents.agent_paused')
                          : t('agents.agent_resumed'),
                      )
                    }
                  >
                    {enabled
                      ? t('agents.device_requests_with_its_api_key')
                      : t('agents.the_device_can_reconnect_using_its')}
                  </Confirm>
                </>
              )}
              {mutable && agent.data.nodeCount > 0 && (
                <Confirm
                  title={t('agents.rotate_this_api_key')}
                  confirmLabel={t('agents.rotate_api_key')}
                  disabled={action.busy}
                  onConfirm={() =>
                    action.run(async () => {
                      setAgentKey(
                        await api<AgentCredentials>(
                          endpoint + '/rotate-key',
                          'POST',
                        ),
                      )
                    })
                  }
                >
                  {t('agents.the_current_key_will_stop_working')}
                </Confirm>
              )}
              <Confirm
                title={t('agents.delete_this_agent')}
                confirmLabel={t('agents.delete_agent')}
                danger
                disabled={action.busy}
                onConfirm={() =>
                  action.run(async () => {
                    await api(topology, 'DELETE')
                    onChanged()
                    navigate('/console/agents')
                  })
                }
              >
                {t('agents.this_deletes_the_agent_revokes_its')}
              </Confirm>
            </div>
          </section>
          <section className="panel node-panel">
            <div className="panel-heading">
              <div>
                <h2>{t('agents.routes_and_nodes')}</h2>
                <p>
                  {detail.data?.managedNodes.length ?? agent.data.nodeCount}{' '}
                  {t('agents.managed_nodes')}
                </p>
              </div>
              <div className="action-row compact">
                {enabled && (
                  <>
                    <Button
                      size="small"
                      variant="text"
                      startIcon={<MapOutlined />}
                      sx={{ borderRadius: 1, mr: { sm: 1 } }}
                      onClick={() => setEditor('map')}
                    >
                      {t('agents.wizard_select_map')}
                    </Button>
                    <Button
                      size="small"
                      variant="text"
                      startIcon={<UploadFileOutlined />}
                      sx={{ borderRadius: 1 }}
                      onClick={() => setEditor('register')}
                    >
                      {t('agents.wizard_upload_json')}
                    </Button>
                  </>
                )}
                {detail.data && nodes.length > 0 && (
                  <Button size="small" onClick={() => setEditor('replace')}>
                    {t('agents.replace_list')}
                  </Button>
                )}
              </div>
            </div>
            <RoutePreview nodes={nodes} />
            {nodes.length > 0 ? (
              <div className="table-wrap">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('agents.node_id')}</TableCell>
                      <TableCell>{t('agents.coordinates_lat_lng')}</TableCell>
                      <TableCell>{t('agents.free_flow_speed')}</TableCell>
                      <TableCell>{t('agents.signal')}</TableCell>
                      <TableCell>{t('common.actions')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {nodes.map((node) => (
                      <TableRow key={node._id}>
                        <TableCell>
                          {detail.data?.nodeAliases?.map(
                            ({ id, nodeId, name }) =>
                              nodeId === node._id ? (
                                <Typography
                                  key={id}
                                  variant="body2"
                                  sx={{ overflowWrap: 'anywhere' }}
                                >
                                  {name} <code>{id}</code>
                                </Typography>
                              ) : null,
                          )}
                          <code>{node._id}</code>
                          <span className="table-secondary">
                            {node.h3Cells.length} {t('agents.h3_cells')}
                          </span>
                        </TableCell>
                        <TableCell>
                          {node.coordinates?.length ? (
                            <code>{node.coordinates[0].join(', ')}</code>
                          ) : (
                            '—'
                          )}
                          <Button
                            size="small"
                            aria-expanded={expanded === node._id}
                            onClick={() =>
                              setExpanded(
                                expanded === node._id ? null : node._id,
                              )
                            }
                          >
                            {expanded === node._id
                              ? t('agents.collapse')
                              : t('agents.view_details')}
                          </Button>
                          {expanded === node._id && (
                            <div className="node-expanded">
                              {node.coordinates?.length && (
                                <>
                                  <strong>
                                    {t('agents.route_coordinates')}
                                  </strong>
                                  <pre>
                                    {node.coordinates
                                      .map((point) => point.join(', '))
                                      .join('\n')}
                                  </pre>
                                </>
                              )}
                              <strong>
                                {t('agents.h3_cells_in_route_order')}
                              </strong>
                              <pre>{node.h3Cells.join('\n') || '—'}</pre>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {node.freeFlowSpeed == null ? (
                            <Typography variant="body2" color="warning.main">
                              {t('agents.free_flow_missing')}
                            </Typography>
                          ) : (
                            <>
                              {t('traffic_map.speed', {
                                value: node.freeFlowSpeed,
                              })}
                              <span className="table-secondary">
                                {t('agents.free_flow_version', {
                                  value: node.freeFlowVersion ?? 1,
                                })}
                                {node.freeFlowNeedsReview &&
                                  ` · ${t('agents.free_flow_review')}`}
                              </span>
                            </>
                          )}
                          <Button size="small" onClick={() => setRoad(node)}>
                            {t('agents.edit_free_flow_speed')}
                          </Button>
                        </TableCell>
                        <TableCell>
                          {healthByNode.get(node._id) && (
                            <Badge
                              status={healthByNode.get(node._id)!.status}
                            />
                          )}
                          <span className="table-secondary">
                            {formatDate(
                              healthByNode.get(node._id)?.lastSubmissionAt ??
                                undefined,
                            )}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="action-row compact">
                            <Confirm
                              title={t('agents.remove_this_node')}
                              confirmLabel={t('agents.remove_node')}
                              disabled={action.busy}
                              onConfirm={() =>
                                action.run(async () => {
                                  await api(
                                    topology + '/nodes/' + node._id,
                                    'DELETE',
                                  )
                                  reload()
                                }, t('agents.node_list_updated'))
                              }
                            >
                              {t('agents.the_node_will_be_deleted_if')}
                            </Confirm>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <Empty
                title={
                  detail.loading
                    ? t('agents.loading_nodes')
                    : t('agents.no_nodes_yet')
                }
              >
                {t('agents.registered_routes_will_appear_here')}
              </Empty>
            )}
          </section>
        </>
      )}
      <CredentialsDialog
        credentials={agentKey}
        onClose={() => setAgentKey(null)}
      />
      <Dialog
        open={road !== null}
        onClose={() => !roadAction.busy && setRoad(null)}
        fullWidth
        maxWidth="xs"
      >
        {road && (
          <form
            key={road._id}
            onSubmit={(event) => {
              const data = submitForm(event)
              void roadAction.run(async () => {
                await api(endpoint + '/nodes/' + road._id, 'PATCH', {
                  freeFlowSpeed: Number(field(data, 'freeFlowSpeed')),
                })
                setRoad(null)
                reload()
              })
            }}
          >
            <DialogTitle>{t('agents.edit_free_flow_speed')}</DialogTitle>
            <DialogContent className="stack-fields">
              <ErrorNote error={roadAction.error} />
              <TextField
                name="freeFlowSpeed"
                type="number"
                label={t('agents.free_flow_speed')}
                defaultValue={road.freeFlowSpeed ?? ''}
                slotProps={{
                  inputLabel: { shrink: true },
                  htmlInput: { min: 0.01, step: 'any' },
                }}
                required
                fullWidth
                autoFocus
              />
            </DialogContent>
            <DialogActions>
              <Button disabled={roadAction.busy} onClick={() => setRoad(null)}>
                {t('common.dismiss')}
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={roadAction.busy}
              >
                {t('agents.save_changes')}
              </Button>
            </DialogActions>
          </form>
        )}
      </Dialog>
      {editor === 'map' && (
        <NodeRegistrationModal
          center={
            nodes.find((node) => node.coordinates?.length)?.coordinates?.[0]
          }
          title={t('agents.wizard_select_map')}
          needsKey={agent.data?.nodeCount === 0}
          onClose={() => setEditor(null)}
          onSave={async (path) => {
            await registerRoutes({ path })
            reload()
          }}
        />
      )}
      <Dialog
        open={formEditor !== null}
        onClose={() => {
          if (!dialog.busy) setEditor(null)
        }}
        fullWidth
        maxWidth="sm"
      >
        {formEditor && (
          <form
            key={formEditor}
            onSubmit={(event) => {
              const data = submitForm(event)
              void dialog.run(async () => {
                if (formEditor === 'register') {
                  await registerRoutes(readRoutes(field(data, 'route')))
                } else {
                  await api(topology + '/nodes', 'PUT', {
                    nodeIds: data.getAll('keepNode'),
                  })
                }
                setEditor(null)
                reload()
              })
            }}
          >
            <DialogTitle>{titles[formEditor]}</DialogTitle>
            <DialogContent className="stack-fields">
              <ErrorNote error={dialog.error} />
              {formEditor === 'register' && (
                <>
                  {agent.data?.nodeCount === 0 && (
                    <p>{t('agents.register_routes_to_receive_a_new')}</p>
                  )}
                  <RouteField
                    disabled={dialog.busy}
                    onUpload={(file) =>
                      void dialog.run(async () => {
                        await registerRoutes(readRoutes(await file.text()))
                        setEditor(null)
                        reload()
                      })
                    }
                  />
                </>
              )}
              {formEditor === 'replace' && (
                <>
                  <p>{t('agents.uncheck_the_nodes_to_remove_nodes')}</p>
                  <fieldset className="node-checklist">
                    <legend>{t('agents.keep_selected_nodes')}</legend>
                    {(detail.data?.managedNodes ?? []).map((id) => (
                      <label key={id}>
                        <input
                          type="checkbox"
                          name="keepNode"
                          value={id}
                          defaultChecked
                        />
                        <code>{id}</code>
                      </label>
                    ))}
                  </fieldset>
                </>
              )}
            </DialogContent>
            <DialogActions>
              <Button
                size="small"
                disabled={dialog.busy}
                onClick={() => setEditor(null)}
              >
                {t('common.dismiss')}
              </Button>
              <Button
                size="small"
                disabled={dialog.busy}
                type="submit"
                variant="contained"
              >
                {t('agents.save_changes')}
              </Button>
            </DialogActions>
          </form>
        )}
      </Dialog>
    </>
  )
}

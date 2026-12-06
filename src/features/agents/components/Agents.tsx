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
  Grid,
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
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef } from '@mui/x-data-grid'
import MapOutlined from '@mui/icons-material/MapOutlined'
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
import {
  Badge,
  Confirm,
  CredentialsDialog,
  Empty,
  ErrorNote,
} from '../../../components/ui'
import { field, submitForm, useAction } from '../../../utils/forms'
import { AgentHealthDonut } from './AgentHealthDonut'
import type { FleetStats, HealthCounts } from './AgentHealthDonut'
import { NodeRegistrationModal } from './NodeRegistrationModal'

const agentRowId = (agent: Agent) => agent.agentId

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
  const admin = profile.role === 'ADMIN'
  const quota = stats?.maxAgentsAllowed ?? profile.maxAgentsAllowed
  const list = useList<Agent>('/agents', 'agents', 'after', 30_000)
  const health = useResource<HealthCounts>(
    admin ? null : '/agents/health',
    30_000,
  )
  const fleet = useResource<FleetStats>(
    admin ? '/admin/stats/topology' : null,
    30_000,
  )
  const aggregate = admin ? fleet : health
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const value = search.trim().toLowerCase()
  const shown = list.items.filter(
    (agent) =>
      (!filter || filter === agent.status) &&
      (!value ||
        agent.agentId.includes(value) ||
        agent.name?.toLowerCase().includes(value)),
  )
  const columns: GridColDef<Agent>[] = [
    {
      field: 'name',
      headerName: t('ui.agent_id'),
      minWidth: 220,
      flex: 1,
      renderCell: ({ row }) => (
        <Stack sx={{ justifyContent: 'center', height: '100%', minWidth: 0 }}>
          {row.name && (
            <Typography
              variant="body1"
              noWrap
              sx={{ fontWeight: 700 }}
            >
              {row.name}
            </Typography>
          )}
          <Typography
            component="code"
            variant="inherit"
            noWrap
            title={row.agentId}
          >
            {row.agentId}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'status',
      headerName: t('common.status'),
      width: 129,
      renderCell: ({ row }) => <Badge status={row.status} />,
    },
    {
      field: 'health',
      headerName: t('agents.signal'),
      width: 150,
      valueGetter: (_, row) => row.health?.status,
      renderCell: ({ row }) =>
        row.health ? (
          <Stack
            sx={{
              justifyContent: 'center',
              alignItems: 'flex-start',
              height: '100%',
            }}
          >
            <Badge status={row.health.status} />
            {row.health.lastSubmissionAt && (
              <Typography variant="inherit" color="text.secondary" noWrap>
                {formatDate(row.health.lastSubmissionAt)}
              </Typography>
            )}
          </Stack>
        ) : (
          '—'
        ),
    },
    {
      field: 'nodeCount',
      headerName: t('agents.nodes'),
      width: 75,
      type: 'number',
    },
    {
      field: 'actions',
      headerName: t('common.actions'),
      width: 115,
      sortable: false,
      filterable: false,
      renderCell: ({ row, hasFocus }) => (
        <Button
          size="small"
          tabIndex={hasFocus ? 0 : -1}
          onClick={() => {
            const id = encodeURIComponent(row.agentId)
            navigate(
              admin
                ? `/console/admin/agents/${id}`
                : row.status === 'DRAFT'
                  ? `/console/agents/create?draft=${id}`
                  : `/console/agents/${id}`,
            )
          }}
        >
          {t(
            !admin && row.status === 'DRAFT'
              ? 'agents.wizard_continue_draft'
              : 'agents.details',
          )}
        </Button>
      ),
    },
  ]

  return (
    <Stack spacing={1.5}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: admin ? 'row' : { xs: 'column', sm: 'row' },
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: admin ? 1 : 2,
          pb: admin ? 0 : 1.5,
        }}
      >
        <Box>
          <Typography
            component="h1"
            variant="h4"
            sx={{
              fontWeight: 700,
              ...(admin
                ? {}
                : { fontSize: { sm: '2.375rem' }, lineHeight: 1.2 }),
            }}
          >
            {t(admin ? 'console.edge_agents' : 'agents.my_agents')}
          </Typography>
          {!admin && (
            <Typography
              variant="subtitle1"
              color="text.secondary"
              sx={{ mt: 0.5 }}
            >
              {t('common.agent_quota')} · {stats?.quotaUsed ?? '—'} / {quota}
            </Typography>
          )}
        </Box>
        {!admin && (
          <Button
            size="medium"
            startIcon={<Add />}
            variant="contained"
            onClick={() => navigate('/console/agents/create')}
            sx={{ flexShrink: 0, minHeight: 46, px: 3, py: 1, borderRadius: 1 }}
          >
            {t('agents.create_agent')}
          </Button>
        )}
      </Box>
      <ErrorNote error={list.error} />
      {!admin && quota === 0 && (
        <Alert
          severity="info"
          action={
            <Button size="small" onClick={() => navigate('/console/billing')}>
              {t('agents.view_plans')}
            </Button>
          }
        >
          {t('agents.choose_a_plan_to_get_an')}
        </Alert>
      )}
      <Grid
        container
        spacing={{ xs: 1.5, md: 3 }}
        columns={10}
        sx={{ alignItems: 'flex-start' }}
      >
        <Grid size={{ xs: 10, md: 8 }} sx={{ minWidth: 0 }}>
          <Paper
            component="section"
            variant="outlined"
            sx={{ borderRadius: 2, boxShadow: 1, overflow: 'hidden' }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={admin ? 1 : 2}
              useFlexGap
              sx={{
                p: admin ? 1.5 : 2,
                ...(admin
                  ? {}
                  : { alignItems: { xs: 'stretch', sm: 'center' } }),
              }}
            >
              <TextField
                size={admin ? 'small' : 'medium'}
                label={t('agents.search_agent_id')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                sx={{ flex: { sm: '1 1 0' }, minWidth: 0 }}
              />
              <TextField
                select
                size={admin ? 'small' : 'medium'}
                label={t('common.status')}
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                sx={{ width: { sm: 150 }, flexShrink: 0 }}
              >
                <MenuItem value="">{t('agents.all')}</MenuItem>
                <MenuItem value="ONLINE">{t('ui.routes_registered')}</MenuItem>
                <MenuItem value="OFFLINE">{t('ui.ready')}</MenuItem>
                <MenuItem value="DRAFT">{t('agents.wizard_draft')}</MenuItem>
                <MenuItem value="PAUSED">{t('ui.pause')}</MenuItem>
                <MenuItem value="REVOKED">{t('ui.revoked')}</MenuItem>
              </TextField>
              <Button
                size={admin ? 'small' : 'medium'}
                sx={admin ? undefined : { height: 56, px: 2, flexShrink: 0 }}
                disabled={list.loading}
                onClick={() => {
                  refreshStats()
                  aggregate.reload()
                  void list.reload()
                }}
              >
                {t('common.refresh')}
              </Button>
            </Stack>
            <Box
              sx={{
                height: Math.max(174, 102 + Math.min(shown.length, 9) * 53),
              }}
            >
              <DataGrid
                rows={shown}
                columns={columns}
                getRowId={agentRowId}
                density="compact"
                rowHeight={76}
                disableRowSelectionOnClick
                loading={list.loading && !list.items.length}
                initialState={{
                  pagination: { paginationModel: { pageSize: 10 } },
                }}
                pageSizeOptions={[10, 25, 50]}
                localeText={{
                  paginationRowsPerPage: t('fl.rows_per_page'),
                  paginationDisplayedRows: ({ from, to, count }) =>
                    t('fl.page_range', { from, to, count }),
                  noRowsLabel: t(
                    list.items.length
                      ? 'agents.no_matching_agents'
                      : 'agents.no_agents_yet',
                  ),
                }}
                sx={{
                  border: 0,
                  borderTop: 1,
                  borderColor: 'divider',
                  '& .MuiDataGrid-columnHeaderTitle': {
                    fontSize: '1rem',
                    fontWeight: 600,
                  },
                  '& .MuiDataGrid-cell': { fontSize: '0.95rem' },
                  '& .MuiDataGrid-cell .badge': { fontSize: '0.875rem' },
                }}
              />
            </Box>
            {list.next && (
              <Button
                size="small"
                sx={{ m: 1 }}
                onClick={() => void list.more()}
                disabled={list.loading}
              >
                {t('agents.load_more_agents')}
              </Button>
            )}
          </Paper>
        </Grid>
        <Grid size={{ xs: 10, md: 2 }} sx={{ minWidth: 0 }}>
          <AgentHealthDonut
            counts={admin ? fleet.data?.health : health.data}
            fleet={fleet.data}
            loading={aggregate.loading}
            error={aggregate.error}
          />
        </Grid>
      </Grid>
    </Stack>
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
  readOnly = false,
}: {
  agentId: string
  navigate: (path: string) => void
  onChanged: () => void
  readOnly?: boolean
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
            onClick={() =>
              navigate(readOnly ? '/console/admin/agents' : '/console/agents')
            }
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
          {!readOnly && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>{t('agents.manage_agents')}</h2>
                  <p>
                    {t('agents.last_data_received')}{' '}
                    {formatDate(
                      agent.data.health?.lastSubmissionAt ?? undefined,
                    )}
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
          )}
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
                {!readOnly && enabled && (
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
                {!readOnly && detail.data && nodes.length > 0 && (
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
                      {!readOnly && (
                        <TableCell>{t('common.actions')}</TableCell>
                      )}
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
                          {!readOnly && (
                            <Button size="small" onClick={() => setRoad(node)}>
                              {t('agents.edit_free_flow_speed')}
                            </Button>
                          )}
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
                        {!readOnly && (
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
                        )}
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

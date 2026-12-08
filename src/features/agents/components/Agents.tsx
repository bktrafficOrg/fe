import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Grid,
  Paper,
  Stack,
  TextField,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material'
import Add from '@mui/icons-material/Add'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef } from '@mui/x-data-grid'
import MapOutlined from '@mui/icons-material/MapOutlined'
import Route from '@mui/icons-material/Route'
import { latLngBounds } from 'leaflet'
import {
  CircleMarker,
  MapContainer,
  Polyline,
  TileLayer,
  Tooltip as MapTooltip,
  useMap,
} from 'react-leaflet'
import { initialCenter, useBasemap, voyagerAttribution } from '../../map/basemap'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { formatDate } from '../../../utils/format'
import { api } from '../../../services/http'
import type { Profile } from '../../auth/types'
import type {
  Agent,
  AgentCredentials,
  AgentStats,
  AgentTopology,
  NamedRoute,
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
import { submitForm, useAction } from '../../../utils/forms'
import { AgentHealthDonut } from './AgentHealthDonut'
import { AgentConfiguration } from './AgentConfiguration'
import type { FleetStats, HealthCounts } from './AgentHealthDonut'
import { NodeRegistrationModal } from './NodeRegistrationModal'
import { NodeJsonDialog } from './NodeJsonDialog'
import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import {
  createAgentTopology,
  downloadAgentTopology,
  needsAgentSetup,
  normalizeAgentTopology,
} from '../utils/agentTopology'

const agentRowId = (agent: Agent) => agent.agentId
const getAgentRowHeight = () => 'auto' as const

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
  const detailsPath = (agent: Agent) =>
    `${admin ? '/console/admin/agents' : '/console/agents'}/${encodeURIComponent(agent.agentId)}`
  const columns: GridColDef<Agent>[] = [
    {
      field: 'name',
      headerName: t('agents.wizard_name'),
      minWidth: 168,
      headerClassName: 'agent-identity-cell',
      cellClassName: 'agent-identity-cell',
      flex: 1,
      renderCell: ({ row, hasFocus }) => (
        <Button
          size="small"
          color="inherit"
          tabIndex={hasFocus ? 0 : -1}
          onClick={(event) => {
            event.stopPropagation()
            navigate(detailsPath(row))
          }}
          sx={{ px: 0, maxWidth: '100%', textTransform: 'none' }}
        >
          <Typography
            component="span"
            variant="body1"
            noWrap
            title={row.name}
            sx={{ fontWeight: 700, lineHeight: 1.35 }}
          >
            {row.name || t('agents.unnamed_agent')}
          </Typography>
        </Button>
      ),
    },
    {
      field: 'flMode',
      headerName: t('agents.fl_mode'),
      width: 108,
      valueGetter: (_, row) => row.flMode ?? 'PUBLIC',
      renderCell: ({ value }) => (
        <Chip
          size="small"
          variant="outlined"
          color={value === 'PUBLIC' ? 'primary' : 'default'}
          label={t(`agents.fl_mode_${value}`)}
        />
      ),
    },
    {
      field: 'status',
      headerName: t('common.status'),
      width: 129,
      renderCell: ({ row }) => <Badge status={row.status} />,
    },
    {
      field: 'signalStatus',
      headerName: t('agents.signal'),
      width: 150,
      valueGetter: (_, row) => row.signalStatus ?? row.health?.status,
      renderCell: ({ row, value, tabIndex }) => {
        if (!value) return '—'

        const lastSeenAt = row.lastSeenAt ?? row.health?.lastSubmissionAt
        if (!lastSeenAt) return <Badge status={value} />

        return (
          <Tooltip
            describeChild
            title={t('agents.last_seen', { date: formatDate(lastSeenAt) })}
          >
            <span tabIndex={tabIndex}>
              <Badge status={value} />
            </span>
          </Tooltip>
        )
      },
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
      width: 152,
      sortable: false,
      filterable: false,
      renderCell: ({ row, hasFocus }) => (
        <Button
          size="small"
          tabIndex={hasFocus ? 0 : -1}
          onClick={(event) => {
            event.stopPropagation()
            navigate(
              !admin && needsAgentSetup(row)
                ? `/console/agents/create?resume=${encodeURIComponent(row.agentId)}`
                : detailsPath(row),
            )
          }}
        >
          {t(
            !admin && needsAgentSetup(row)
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
                display: 'flex',
                flexDirection: 'column',
                minHeight: 174,
                maxHeight: 579,
              }}
            >
              <DataGrid
                rows={shown}
                columns={columns}
                getRowId={agentRowId}
                density="compact"
                getRowHeight={getAgentRowHeight}
                disableRowSelectionOnClick
                onRowClick={({ row }) => navigate(detailsPath(row))}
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
                  '& .MuiDataGrid-cell': {
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: '0.95rem',
                    py: 1.5,
                  },
                  '& .MuiDataGrid-row': { cursor: 'pointer' },
                  '& .MuiDataGrid-columnHeader.agent-identity-cell, & .MuiDataGrid-cell.agent-identity-cell':
                    {
                      pl: 2,
                    },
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

function FitRouteBounds({
  south,
  west,
  north,
  east,
}: {
  south: number
  west: number
  north: number
  east: number
}) {
  const map = useMap()
  useEffect(() => {
    map.fitBounds([[south, west], [north, east]], {
      padding: [24, 24],
      maxZoom: 18,
    })
  }, [map, south, west, north, east])
  return null
}

function RoutePreview({ nodes }: { nodes: RoadNode[] }) {
  const { t } = useTranslation()
  const basemap = useBasemap()
  const paths = nodes.flatMap(({ _id, nodeName, coordinates }) =>
    coordinates?.length ? [{ id: _id, name: nodeName ?? _id, coordinates }] : [],
  )
  const bounds = latLngBounds(paths.flatMap(({ coordinates }) => coordinates))
  const colors = ['#ae481e', '#285f58', '#8e5a39', '#365782']

  return (
    <div className="route-preview">
      {bounds.isValid() ? (
        <div
          role="region"
          aria-label={t('agents.map_of_the_assigned_road_routes')}
        >
          <MapContainer
            center={initialCenter}
            zoom={13}
            maxZoom={20}
            scrollWheelZoom={false}
          >
            {basemap?.url && (
              <TileLayer
                url={basemap.url}
                attribution={voyagerAttribution}
                maxZoom={20}
              />
            )}
            <FitRouteBounds
              south={bounds.getSouth()}
              west={bounds.getWest()}
              north={bounds.getNorth()}
              east={bounds.getEast()}
            />
            {paths.map(({ id, name, coordinates }, index) => {
              const pathOptions = { color: colors[index % colors.length] }
              return coordinates.length === 1 ? (
                <CircleMarker
                  key={id}
                  center={coordinates[0]}
                  radius={4}
                  pathOptions={pathOptions}
                >
                  <MapTooltip>{name}</MapTooltip>
                </CircleMarker>
              ) : (
                <Polyline
                  key={id}
                  positions={coordinates}
                  pathOptions={pathOptions}
                >
                  <MapTooltip>{name}</MapTooltip>
                </Polyline>
              )
            })}
          </MapContainer>
        </div>
      ) : (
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
  const [tab, setTab] = useState(0)
  const [agentKey, setAgentKey] = useState<AgentCredentials | null>(null)
  const [editor, setEditor] = useState<'map' | 'register' | 'replace' | null>(
    null,
  )
  const [expanded, setExpanded] = useState<string | null>(null)
  const [road, setRoad] = useState<RoadNode | null>(null)
  const dialog = useAction()
  const aliases = new Map(
    detail.data?.nodeAliases?.map(({ nodeId, name }) => [nodeId, name]),
  )
  const indexedTopology = detail.data?.topology
    ? normalizeAgentTopology(detail.data.topology, aliases)
    : createAgentTopology(
        detail.data?.nodes.map(({ _id }) => _id) ?? [],
        detail.data?.connections ?? [],
        aliases,
      )
  const nodeIndexes = new Map(
    Object.entries(indexedTopology.nodes).map(([index, node]) => [
      node.id,
      { index: Number(index), name: node.name },
    ]),
  )
  const nodes = (detail.data?.nodes ?? [])
    .map((node) => ({
      ...node,
      index: nodeIndexes.get(node._id)?.index,
      nodeName:
        node.nodeName?.trim() ||
        aliases.get(node._id)?.trim() ||
        nodeIndexes.get(node._id)?.name,
    }))
    .map((node, index) => ({ ...node, index: node.index ?? index }))
    .sort((left, right) => left.index - right.index)
  const nodeById = new Map(nodes.map((node) => [node._id, node]))
  const healthByNode = new Map(
    agent.data?.health?.nodes?.map((node) => [node.nodeId, node]),
  )
  const status = agent.data?.status
  const signalStatus = agent.data?.signalStatus ?? agent.data?.health?.status
  const enabled = status === 'ONLINE' || status === 'OFFLINE'
  const mutable = Boolean(status && status !== 'REVOKED' && status !== 'DRAFT')

  function reload() {
    agent.reload()
    detail.reload()
    onChanged()
  }

  async function registerRoutes(payload: NamedRoute | { nodes: NamedRoute[] }) {
    const { agentId, apiKey } = await api<{ agentId: string; apiKey?: string }>(
      endpoint + '/routes',
      'POST',
      payload,
    )
    if (apiKey) setAgentKey({ agentId, apiKey })
  }

  return (
    <Stack spacing={1.5}>
      <Box className="page-head" sx={{ mb: 0 }}>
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
        </div>
        <div className="action-row compact">
          {status && <Badge status={status} />}
          {signalStatus && <Badge status={signalStatus} />}
        </div>
      </Box>
      <Tabs
        value={tab}
        onChange={(_, value: number) => setTab(value)}
        aria-label={t('agents.agent_details')}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ minHeight: 42, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab
          id="agent-tab-0"
          aria-controls="agent-panel-0"
          label={t('agents.routes_nodes_tab')}
          sx={{ minHeight: 42 }}
        />
        <Tab
          id="agent-tab-1"
          aria-controls="agent-panel-1"
          label={t('console.settings')}
          sx={{ minHeight: 42 }}
        />
      </Tabs>
      <ErrorNote error={action.error || agent.error || detail.error} />
      {action.success && (
        <Alert severity="success" className="notice">
          {action.success}
        </Alert>
      )}
      {!agent.data && agent.loading && (
        <p className="loading">{t('agents.loading_agents')}</p>
      )}
      <Box
        role="tabpanel"
        id="agent-panel-0"
        aria-labelledby="agent-tab-0"
        hidden={tab !== 0}
      >
        {agent.data && (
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
                {nodes.length > 0 && (
                  <Button
                    size="small"
                    startIcon={<DownloadOutlined />}
                    onClick={() => downloadAgentTopology(indexedTopology)}
                  >
                    {t('agents.wizard_download')}
                  </Button>
                )}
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
            {tab === 0 && <RoutePreview nodes={nodes} />}
            {nodes.length > 0 ? (
              <div className="table-wrap">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell
                        align="center"
                        sx={{ width: 64, px: 1, fontFamily: 'monospace' }}
                      >
                        #
                      </TableCell>
                      <TableCell>{t('agents.wizard_new_node_name')}</TableCell>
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
                        <TableCell
                          align="center"
                          sx={{ px: 1, fontFamily: 'monospace' }}
                        >
                          {node.index}
                        </TableCell>
                        <TableCell>
                          {node.nodeName ? (
                            <>
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 650,
                                  overflowWrap: 'anywhere',
                                }}
                              >
                                {node.nodeName}
                              </Typography>
                              <code className="table-secondary">
                                {node._id}
                              </code>
                            </>
                          ) : (
                            <code>{node._id}</code>
                          )}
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
                              <Typography
                                component="h3"
                                variant="subtitle2"
                                gutterBottom
                              >
                                {node.nodeName || node._id}
                              </Typography>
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
                              {t('agents.builder_edit_segment')}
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
        )}
      </Box>
      <Box
        role="tabpanel"
        id="agent-panel-1"
        aria-labelledby="agent-tab-1"
        hidden={tab !== 1}
      >
        {agent.data && (
          <Stack spacing={2}>
            <AgentConfiguration agent={agent.data} onChanged={agent.reload} />
            {!readOnly && (
              <Paper component="section" variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={1.5}>
                  <Typography component="h2" variant="h6">
                    {t('agents.manage_agents')}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t('agents.last_data_received')}{' '}
                    {formatDate(
                      agent.data.health?.lastSubmissionAt ?? undefined,
                    )}
                  </Typography>
                  <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
                    {mutable && (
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
                  </Stack>
                </Stack>
              </Paper>
            )}
          </Stack>
        )}
      </Box>
      <CredentialsDialog
        credentials={agentKey}
        onClose={() => setAgentKey(null)}
      />
      {road && (
        <NodeRegistrationModal
          key={road._id}
          center={road.coordinates?.[0]}
          title={t('agents.builder_edit_segment')}
          initialSegment={{
            path: road.coordinates ?? [],
            nodeName: road.nodeName,
            freeFlowSpeed: road.freeFlowSpeed,
          }}
          onClose={() => setRoad(null)}
          onSave={async ({ path, nodeName, freeFlowSpeed }) => {
            const geometryChanged =
              path.length > 0 &&
              JSON.stringify(path) !== JSON.stringify(road.coordinates)
            await api(endpoint + '/nodes/' + road._id, 'PATCH', {
              nodeName,
              freeFlowSpeed,
              ...(geometryChanged && { path }),
            })
            reload()
          }}
        />
      )}
      {editor === 'map' && (
        <NodeRegistrationModal
          center={
            nodes.find((node) => node.coordinates?.length)?.coordinates?.[0]
          }
          title={t('agents.wizard_select_map')}
          needsKey={agent.data?.nodeCount === 0}
          onClose={() => setEditor(null)}
          onSave={async (segment) => {
            await registerRoutes(segment)
            reload()
          }}
        />
      )}
      {editor === 'register' && (
        <NodeJsonDialog
          multiple
          onClose={() => setEditor(null)}
          onSave={async (routes) => {
            await registerRoutes({ nodes: routes })
            reload()
          }}
        />
      )}
      <Dialog
        open={editor === 'replace'}
        onClose={() => {
          if (!dialog.busy) setEditor(null)
        }}
        fullWidth
        maxWidth="sm"
      >
        {editor === 'replace' && (
          <form
            onSubmit={(event) => {
              const data = submitForm(event)
              void dialog.run(async () => {
                await api(topology + '/nodes', 'PUT', {
                  nodeIds: data.getAll('keepNode'),
                })
                setEditor(null)
                reload()
              })
            }}
          >
            <DialogTitle>{t('agents.replace_node_list')}</DialogTitle>
            <DialogContent className="stack-fields">
              <ErrorNote error={dialog.error} />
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
                    {nodeById.get(id)?.nodeName || <code>{id}</code>}
                  </label>
                ))}
              </fieldset>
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
    </Stack>
  )
}

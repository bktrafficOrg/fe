import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import MoreVert from '@mui/icons-material/MoreVert'
import EditOutlined from '@mui/icons-material/EditOutlined'
import PauseOutlined from '@mui/icons-material/PauseOutlined'
import PlayArrowOutlined from '@mui/icons-material/PlayArrowOutlined'
import { FLServerDeleteDialog } from './FLServerDeleteDialog'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef } from '@mui/x-data-grid'
import { ErrorNote } from '../../components/ui'
import { useResource } from '../../hooks/useApi'
import { ApiError } from '../../services/http'
import { message } from '../../utils/forms'
import {
  flApiPath,
  flPagePath,
  flPollMs,
  getFLConfig,
  isOnline,
  patchFLConfig,
} from './flApi'
import type { FLConfig, FLServer } from './flApi'
import { AddFLServerDialog } from './AddFLServerDialog'
import {
  managementTableCardSx,
  managementTableGridSx,
  managementTableRowHeight,
  managementTableToolbarPadding,
  managementTableViewportSx,
} from '../../components/managementTableStyles'
import { SchemaVersionChip } from '../../components/SchemaVersionChip'
import { VersionChip } from './FLStatus'

const rowId = (row: FLServer) => row.serverId

export default function FLServerListPage({
  navigate,
}: {
  navigate: (path: string) => void
}) {
  const { t } = useTranslation()
  const list = useResource<FLServer[]>(flApiPath, flPollMs)
  const inFlight = useRef(new Set<string>())
  const [pending, setPending] = useState<string[]>([])
  const [updates, setUpdates] = useState<Record<string, FLConfig>>({})
  const [notice, setNotice] = useState<{
    text: string
    severity: 'success' | 'warning'
  }>()
  const [removalTarget, setRemovalTarget] = useState<FLServer>()
  const [deleted, setDeleted] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const open = (id: string) =>
    navigate(`${flPagePath}/${encodeURIComponent(id)}`)
  const rows = useMemo(
    () =>
      (list.data ?? [])
        .filter((row) => !deleted.includes(row.serverId))
        .map((row) => {
          const update = updates[row.serverId]
          return update && update.configVersion > row.configVersion
            ? {
                ...row,
                configVersion: update.configVersion,
                training_enabled: update.training_enabled,
              }
            : row
        }),
    [deleted, list.data, updates],
  )

  async function toggle(row: FLServer, enabled: boolean) {
    const id = row.serverId
    if (inFlight.current.has(id)) return
    inFlight.current.add(id)
    setPending([...inFlight.current])
    try {
      const current = await getFLConfig(id)
      if (current.config.configVersion !== row.configVersion) {
        throw new ApiError(412, t('fl.conflict'))
      }
      const updated = await patchFLConfig(
        id,
        { training_enabled: enabled },
        current.etag,
      )
      setUpdates((previous) => ({ ...previous, [id]: updated.config }))
    } catch (error) {
      setNotice({
        severity: 'warning',
        text:
          error instanceof ApiError && error.status === 412
            ? t('fl.conflict')
            : message(error),
      })
    } finally {
      inFlight.current.delete(id)
      setPending([...inFlight.current])
      list.reload()
    }
  }

  return (
    <Stack spacing={1.5} sx={{ minWidth: 0 }}>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          {t('fl.servers')}
        </Typography>
        {[...new Set(rows.filter((row) => isOnline(row)).map((row) => row.schemaVersion))]
          .sort()
          .map((version) => <SchemaVersionChip key={version} version={version} />)}
      </Stack>
      {adding && (
        <AddFLServerDialog
          onClose={() => setAdding(false)}
          onCreated={list.reload}
          onOpen={open}
        />
      )}
      <ErrorNote error={list.error} />
      <FLServerGrid
        rows={rows}
        loading={list.loading && !list.data}
        pending={pending}
        onOpen={open}
        onAdd={() => setAdding(true)}
        onToggle={toggle}
        onDelete={setRemovalTarget}
      />
      {removalTarget && (
        <FLServerDeleteDialog
          server={removalTarget}
          onClose={() => setRemovalTarget(undefined)}
          onDeleted={() => {
            setDeleted((previous) => [...previous, removalTarget.serverId])
            setRemovalTarget(undefined)
            list.reload()
            setNotice({ severity: 'success', text: t('fl.server_deleted') })
          }}
        />
      )}
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={8000}
        onClose={() => setNotice(undefined)}
      >
        <Alert severity={notice?.severity} onClose={() => setNotice(undefined)}>
          {notice?.text}
        </Alert>
      </Snackbar>
    </Stack>
  )
}

function FLServerGrid({
  rows,
  loading,
  pending,
  onOpen,
  onAdd,
  onToggle,
  onDelete,
}: {
  rows: FLServer[]
  loading: boolean
  pending: string[]
  onOpen: (id: string) => void
  onAdd: () => void
  onToggle: (row: FLServer, enabled: boolean) => void
  onDelete: (row: FLServer) => void
}) {
  const { t } = useTranslation()
  const [menu, setMenu] = useState<{ anchor: HTMLElement; id: string }>()
  const target = rows.find((row) => row.serverId === menu?.id)
  const closeMenu = () => setMenu(undefined)
  const columns: GridColDef<FLServer>[] = [
    {
      field: 'name',
      headerName: t('fl.name'),
      minWidth: 145,
      flex: 1,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Typography variant="body1" noWrap sx={{ fontSize: '1.125rem', fontWeight: 700 }}>
            {row.name}
          </Typography>
          <SchemaVersionChip version={row.schemaVersion} />
        </Stack>
      ),
    },
    {
      field: 'status',
      headerName: t('fl.status'),
      width: 90,
      valueGetter: (_, row) => isOnline(row),
      renderCell: ({ value }) => (
        <Chip
          size="small"
          color={value ? 'success' : 'default'}
          label={t(value ? 'fl.online' : 'fl.offline')}
        />
      ),
    },
    {
      field: 'currentRoundStatus',
      headerName: t('fl.round_status'),
      minWidth: 112,
      flex: 0.7,
      valueFormatter: (value) => value || '—',
    },
    {
      field: 'configVersion',
      headerName: t('fl.config_version'),
      width: 145,
      renderCell: ({ row }) => <VersionChip server={row} />,
    },
    {
      field: 'actions',
      headerName: t('fl.actions'),
      width: 84,
      align: 'right',
      sortable: false,
      filterable: false,
      renderCell: ({ row, hasFocus }) => (
        <IconButton
          size="small"
          aria-label={t('fl.actions')}
          aria-haspopup="menu"
          aria-expanded={menu?.id === row.serverId}
          tabIndex={hasFocus ? 0 : -1}
          onClick={(event) => {
            event.stopPropagation()
            setMenu({ anchor: event.currentTarget, id: row.serverId })
          }}
        >
          <MoreVert fontSize="small" />
        </IconButton>
      ),
    },
  ]
  return (
    <Paper component="section" variant="outlined" sx={managementTableCardSx}>
      <Stack
        direction="row"
        sx={{
          justifyContent: 'flex-end',
          alignItems: 'center',
          p: managementTableToolbarPadding,
          minHeight: 64,
        }}
      >
        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          onClick={onAdd}
          sx={{ borderRadius: 1, flexShrink: 0 }}
        >
          {t('fl.add_server')}
        </Button>
      </Stack>
      <Box sx={managementTableViewportSx}>
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={rowId}
          onRowClick={({ row }) => onOpen(row.serverId)}
          onCellKeyDown={({ row, field }, event) => {
            if (field !== 'actions' && event.key === 'Enter')
              onOpen(row.serverId)
          }}
          loading={loading}
          density="compact"
          getRowHeight={managementTableRowHeight}
          disableRowSelectionOnClick
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          localeText={{
            noRowsLabel: t('fl.no_servers'),
            paginationRowsPerPage: t('fl.rows_per_page'),
            paginationDisplayedRows: ({ from, to, count }) =>
              t('fl.page_range', { from, to, count }),
          }}
          sx={{
            ...managementTableGridSx,
            '& .MuiDataGrid-columnHeader[data-field="name"], & .MuiDataGrid-cell[data-field="name"]':
              { pl: 2 },
            '& .MuiDataGrid-row:hover [data-field="name"]':
              {
                color: 'primary.main',
                textDecoration: 'underline',
              },
          }}
        />
      </Box>
      <Menu
        open={Boolean(menu && target)}
        anchorEl={menu?.anchor}
        onClose={closeMenu}
        onClick={(event) => event.stopPropagation()}
      >
        <MenuItem
          onClick={() => {
            closeMenu()
            if (target) onOpen(target.serverId)
          }}
        >
          <ListItemIcon>
            <EditOutlined fontSize="small" />
          </ListItemIcon>
          {t('fl.view_edit_details')}
        </MenuItem>
        <MenuItem
          disabled={!target || pending.includes(target.serverId)}
          onClick={() => {
            closeMenu()
            if (target) onToggle(target, !target.training_enabled)
          }}
        >
          <ListItemIcon>
            {target?.training_enabled ? (
              <PauseOutlined fontSize="small" />
            ) : (
              <PlayArrowOutlined fontSize="small" />
            )}
          </ListItemIcon>
          {t(
            target?.training_enabled ? 'fl.disable_server' : 'fl.enable_server',
          )}
        </MenuItem>
        <Divider />
        <MenuItem
          sx={{ color: 'error.main' }}
          disabled={!target || pending.includes(target.serverId)}
          onClick={() => {
            closeMenu()
            if (target) onDelete(target)
          }}
        >
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlined fontSize="small" />
          </ListItemIcon>
          {t('fl.delete_server')}
        </MenuItem>
      </Menu>
    </Paper>
  )
}

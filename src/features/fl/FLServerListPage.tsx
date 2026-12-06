import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Snackbar,
  Stack,
  Switch,
  Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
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
  const [notice, setNotice] = useState('')
  const [adding, setAdding] = useState(false)
  const open = (id: string) =>
    navigate(`${flPagePath}/${encodeURIComponent(id)}`)
  const rows = useMemo(
    () =>
      (list.data ?? []).map((row) => {
        const update = updates[row.serverId]
        return update && update.configVersion > row.configVersion
          ? {
              ...row,
              configVersion: update.configVersion,
              training_enabled: update.training_enabled,
            }
          : row
      }),
    [list.data, updates],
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
      setNotice(
        error instanceof ApiError && error.status === 412
          ? t('fl.conflict')
          : message(error),
      )
    } finally {
      inFlight.current.delete(id)
      setPending([...inFlight.current])
      list.reload()
    }
  }

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
      >
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          {t('fl.servers')}
        </Typography>
        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          onClick={() => setAdding(true)}
          sx={{ borderRadius: 1, flexShrink: 0 }}
        >
          {t('fl.add_server')}
        </Button>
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
        onToggle={toggle}
      />
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={8000}
        onClose={() => setNotice('')}
      >
        <Alert severity="warning" onClose={() => setNotice('')}>
          {notice}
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
  onToggle,
}: {
  rows: FLServer[]
  loading: boolean
  pending: string[]
  onOpen: (id: string) => void
  onToggle: (row: FLServer, enabled: boolean) => void
}) {
  const { t } = useTranslation()
  const columns: GridColDef<FLServer>[] = [
    { field: 'name', headerName: t('fl.name'), minWidth: 150, flex: 1 },
    {
      field: 'serverId',
      headerName: t('fl.server_id'),
      width: 300,
      renderCell: ({ value }) => (
        <Typography component="code" variant="caption" title={value}>
          {value}
        </Typography>
      ),
    },
    {
      field: 'status',
      headerName: t('fl.status'),
      width: 108,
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
      minWidth: 132,
      flex: 0.7,
      valueFormatter: (value) => value || '—',
    },
    {
      field: 'configVersion',
      headerName: t('fl.config_version'),
      width: 182,
      renderCell: ({ row }) => <VersionChip server={row} />,
    },
    {
      field: 'actions',
      headerName: t('fl.actions'),
      width: 188,
      sortable: false,
      filterable: false,
      renderCell: ({ row, hasFocus }) => (
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ alignItems: 'center', minHeight: '100%' }}
        >
          <Button
            size="small"
            tabIndex={hasFocus ? 0 : -1}
            onClick={() => onOpen(row.serverId)}
          >
            {t('fl.view_edit')}
          </Button>
          <Switch
            size="small"
            checked={row.training_enabled}
            disabled={pending.includes(row.serverId)}
            slotProps={{
              input: {
                'aria-label': `${t('fl.training_enabled')} · ${row.name}`,
                tabIndex: hasFocus ? 0 : -1,
              },
            }}
            onChange={(_, enabled) => onToggle(row, enabled)}
          />
        </Stack>
      ),
    },
  ]
  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Box
        sx={{
          height: Math.max(176, 108 + Math.min(rows.length, 10) * 38),
          minWidth: 0,
        }}
      >
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={rowId}
          loading={loading}
          density="compact"
          disableRowSelectionOnClick
          pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          localeText={{
            noRowsLabel: t('fl.no_servers'),
            paginationRowsPerPage: t('fl.rows_per_page'),
            paginationDisplayedRows: ({ from, to, count }) =>
              t('fl.page_range', { from, to, count }),
          }}
          sx={{ border: 0 }}
        />
      </Box>
    </Paper>
  )
}

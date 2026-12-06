import { useTranslation } from 'react-i18next'
import { PasswordField } from '../../../components/PasswordField'
import { useState } from 'react'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Box,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef } from '@mui/x-data-grid'
import PersonAddOutlined from '@mui/icons-material/PersonAddOutlined'
import { api } from '../../../services/http'
import type { Profile } from '../../auth/types'
import { useList } from '../../../hooks/useApi'
import { Badge, Confirm, ErrorNote } from '../../../components/ui'
import { field, submitForm, useAction } from '../../../utils/forms'

const rowId = (user: Profile) => user.userId

export function Users({ onChanged }: { onChanged: () => void }) {
  const { t } = useTranslation()

  const list = useList<Profile>('/users', 'users')
  const action = useAction()
  const add = useAction()
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const value = search.trim().toLowerCase()
  const users = list.items.filter(
    (user) =>
      !value ||
      [user.email, user.userId, user.displayName].some((part) =>
        part?.toLowerCase().includes(value),
      ),
  )
  const columns: GridColDef<Profile>[] = [
    {
      field: 'email',
      headerName: t('common.account'),
      minWidth: 275,
      flex: 1,
      renderCell: ({ row: user }) => (
        <Stack
          sx={{
            justifyContent: 'center',
            height: '100%',
            minWidth: 0,
            lineHeight: 1.25,
          }}
        >
          <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
            {user.displayName || user.email}
          </Typography>
          {user.displayName && (
            <Typography variant="caption" color="text.secondary" noWrap>
              {user.email}
            </Typography>
          )}
          <Typography
            variant="caption"
            color="text.secondary"
            component="code"
            noWrap
          >
            {user.userId}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'status',
      headerName: t('common.status'),
      width: 150,
      renderCell: ({ row }) => <Badge status={row.status} />,
    },
    {
      field: 'maxAgentsAllowed',
      headerName: t('admin.quota'),
      width: 98,
      type: 'number',
    },
    {
      field: 'actions',
      headerName: t('common.actions'),
      width: 220,
      sortable: false,
      filterable: false,
      renderCell: ({ row: user, hasFocus }) => (
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ alignItems: 'center', height: '100%' }}
        >
          <Confirm
            title={t(
              user.status === 'ACTIVE'
                ? 'admin.suspend_this_account'
                : 'admin.reactivate_this_account',
            )}
            confirmLabel={t(
              user.status === 'ACTIVE' ? 'ui.suspended' : 'admin.reactivate',
            )}
            tabIndex={hasFocus ? 0 : -1}
            disabled={action.busy}
            onConfirm={() =>
              action.run(async () => {
                await api(`/users/${user.userId}/status`, 'PUT', {
                  status: user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                })
                await list.reload()
                onChanged()
              }, t('admin.account_updated'))
            }
          >
            {t(
              user.status === 'ACTIVE'
                ? 'admin.the_user_s_sessions_will_end'
                : 'admin.the_user_can_sign_in_again',
            )}
          </Confirm>
          <Confirm
            title={t('admin.delete_this_account')}
            confirmLabel={t('admin.delete')}
            danger
            tabIndex={hasFocus ? 0 : -1}
            disabled={action.busy}
            onConfirm={() =>
              action.run(async () => {
                await api(`/users/${user.userId}`, 'DELETE')
                await list.reload()
                onChanged()
              }, t('admin.account_deleted'))
            }
          >
            {user.email} {t('admin.and_the_agents_owned_by_this')}
          </Confirm>
        </Stack>
      ),
    },
  ]
  return (
    <>
      <ErrorNote error={action.error || list.error} />
      {(action.success || add.success) && (
        <Alert severity="success">{action.success || add.success}</Alert>
      )}
      <Paper
        component="section"
        variant="outlined"
        sx={{ borderRadius: 2, boxShadow: 1, overflow: 'hidden' }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ p: 1.5, justifyContent: 'space-between' }}
        >
          <TextField
            label={t('admin.search_by_name_email_or_id')}
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ width: { sm: 300 } }}
          />
          <Stack direction="row" spacing={0.5}>
            <Button
              size="small"
              disabled={list.loading}
              onClick={() => void list.reload()}
            >
              {t('common.refresh')}
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={<PersonAddOutlined />}
              onClick={() => setAdding(true)}
            >
              {t('admin.add_account')}
            </Button>
          </Stack>
        </Stack>
        <Box
          sx={{ height: Math.max(176, 99 + Math.min(users.length, 8) * 57) }}
        >
          <DataGrid
            rows={users}
            columns={columns}
            getRowId={rowId}
            density="compact"
            rowHeight={84}
            loading={list.loading && !list.items.length}
            disableRowSelectionOnClick
            initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
            pageSizeOptions={[10, 25, 50]}
            localeText={{
              paginationRowsPerPage: t('fl.rows_per_page'),
              paginationDisplayedRows: ({ from, to, count }) =>
                t('fl.page_range', { from, to, count }),
              noRowsLabel: t(
                value ? 'admin.no_matching_accounts' : 'admin.no_users_yet',
              ),
            }}
            sx={{ border: 0, borderTop: 1, borderColor: 'divider' }}
          />
        </Box>
        {list.next && (
          <Button
            size="small"
            sx={{ m: 1 }}
            disabled={list.loading}
            onClick={() => void list.more()}
          >
            {t('admin.load_more_accounts')}
          </Button>
        )}
      </Paper>
      <Dialog
        open={adding}
        fullWidth
        maxWidth="xs"
        onClose={() => {
          if (!add.busy) setAdding(false)
        }}
      >
        <form
          onSubmit={(event) => {
            const data = submitForm(event)
            void add.run(async () => {
              await api('/users', 'POST', {
                email: field(data, 'email'),
                password: field(data, 'password'),
              })
              setAdding(false)
              await list.reload()
              onChanged()
            }, t('admin.user_account_added'))
          }}
        >
          <DialogTitle>{t('admin.add_user')}</DialogTitle>
          <DialogContent className="stack-fields">
            <ErrorNote error={add.error} />
            <TextField
              name="email"
              label={t('common.email')}
              type="email"
              required
              fullWidth
            />
            <PasswordField
              name="password"
              label={t('admin.initial_password')}
              helperText={t('auth.password_requirements')}
            />
          </DialogContent>
          <DialogActions>
            <Button
              size="small"
              onClick={() => setAdding(false)}
              disabled={add.busy}
            >
              {t('common.dismiss')}
            </Button>
            <Button
              size="small"
              variant="contained"
              type="submit"
              disabled={add.busy}
            >
              {t('admin.create_account')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  )
}

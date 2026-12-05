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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material'
import PersonAddOutlined from '@mui/icons-material/PersonAddOutlined'
import { api } from '../../../services/http'
import type { Profile } from '../../auth/types'
import { useList } from '../../../hooks/useApi'
import { Badge, Confirm, Empty, ErrorNote } from '../../../components/ui'
import { field, submitForm, useAction } from '../../../utils/forms'

export function Users() {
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
  return (
    <>
      <div className="page-head">
        <div>
          <p className="overline">{t('admin.access_management')}</p>
          <h1>{t('admin.user_management')}</h1>
          <p>{t('admin.create_user_accounts_and_manage_access')}</p>
        </div>
        <Button
          size="small"
          variant="contained"
          startIcon={<PersonAddOutlined />}
          onClick={() => setAdding(true)}
        >
          {t('admin.add_account')}
        </Button>
      </div>
      <ErrorNote error={action.error || list.error} />
      {(action.success || add.success) && (
        <Alert severity="success" className="notice">
          {action.success || add.success}
        </Alert>
      )}
      <section className="panel">
        <div className="panel-heading">
          <h2>{t('common.users')}</h2>
          <Button
            size="small"
            disabled={list.loading}
            onClick={() => void list.reload()}
          >
            {t('common.refresh')}
          </Button>
        </div>
        <div className="filters">
          <TextField
            label={t('admin.search_by_name_email_or_id')}
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {users.length ? (
          <div className="table-wrap">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('common.account')}</TableCell>
                  <TableCell>{t('common.status')}</TableCell>
                  <TableCell>{t('admin.quota')}</TableCell>
                  <TableCell>{t('common.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.userId}>
                    <TableCell>
                      <strong>{user.displayName || user.email}</strong>
                      {user.displayName && (
                        <span className="table-secondary">{user.email}</span>
                      )}
                      <code className="table-secondary">{user.userId}</code>
                    </TableCell>
                    <TableCell>
                      <Badge status={user.status} />
                    </TableCell>
                    <TableCell>{user.maxAgentsAllowed} agent</TableCell>
                    <TableCell>
                      <div className="action-row compact">
                        <Confirm
                          title={
                            user.status === 'ACTIVE'
                              ? t('admin.suspend_this_account')
                              : t('admin.reactivate_this_account')
                          }
                          confirmLabel={
                            user.status === 'ACTIVE'
                              ? t('ui.suspended')
                              : t('admin.reactivate')
                          }
                          disabled={action.busy}
                          onConfirm={() =>
                            action.run(async () => {
                              await api(`/users/${user.userId}/status`, 'PUT', {
                                status:
                                  user.status === 'ACTIVE'
                                    ? 'SUSPENDED'
                                    : 'ACTIVE',
                              })
                              await list.reload()
                            }, t('admin.account_updated'))
                          }
                        >
                          {user.status === 'ACTIVE'
                            ? t('admin.the_user_s_sessions_will_end')
                            : t('admin.the_user_can_sign_in_again')}
                        </Confirm>
                        <Confirm
                          title={t('admin.delete_this_account')}
                          confirmLabel={t('admin.delete')}
                          danger
                          disabled={action.busy}
                          onConfirm={() =>
                            action.run(async () => {
                              await api(`/users/${user.userId}`, 'DELETE')
                              await list.reload()
                            }, t('admin.account_deleted'))
                          }
                        >
                          {t('common.account')}
                          {user.email} {t('admin.and_the_agents_owned_by_this')}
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
              list.loading
                ? t('admin.loading_accounts')
                : value
                  ? t('admin.no_matching_accounts')
                  : t('admin.no_users_yet')
            }
          />
        )}
        {list.next && (
          <div className="panel-foot">
            <Button
              size="small"
              disabled={list.loading}
              onClick={() => void list.more()}
            >
              {t('admin.load_more_accounts')}
            </Button>
          </div>
        )}
      </section>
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

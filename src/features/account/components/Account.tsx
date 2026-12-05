import { useTranslation } from 'react-i18next'
import { Alert, Button, TextField } from '@mui/material'
import { api } from '../../../services/http'
import type { Profile } from '../../auth/types'
import { Confirm, ErrorNote } from '../../../components/ui'
import { PasswordField } from '../../../components/PasswordField'
import { field, submitForm, useAction } from '../../../utils/forms'

export function Account({
  profile,
  onProfile,
  onEnd,
}: {
  profile: Profile
  onProfile: (profile: Profile) => void
  onEnd: () => void
}) {
  const { t } = useTranslation()

  const edit = useAction()
  const password = useAction()
  return (
    <>
      <div className="page-head">
        <div>
          <p className="overline">{t('account.settings')}</p>
          <h1>{t('common.account')}</h1>
          <p>{t('account.manage_your_profile_and_sign_in')}</p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="panel settings-card">
          <h2>{t('account.profile')}</h2>
          <p>
            {profile.email} ·{' '}
            {profile.role === 'ADMIN'
              ? t('common.administrator')
              : t('account.user')}
          </p>
          <ErrorNote error={edit.error} />
          {edit.success && <Alert severity="success">{edit.success}</Alert>}
          <form
            className="stack-fields"
            onSubmit={(event) => {
              const data = submitForm(event)
              void edit.run(async () => {
                onProfile(
                  await api<Profile>('/users/me', 'PATCH', {
                    displayName: field(data, 'name'),
                  }),
                )
              }, t('account.profile_saved'))
            }}
          >
            <TextField
              label={t('account.display_name')}
              name="name"
              defaultValue={profile.displayName ?? ''}
              required
              fullWidth
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
            <Button
              size="small"
              type="submit"
              variant="contained"
              disabled={edit.busy}
            >
              {t('account.save_profile')}
            </Button>
          </form>
        </section>
        {profile.hasLocalPassword === true && (
          <section className="panel settings-card">
            <h2>{t('account.change_password')}</h2>
            <p>{t('account.for_accounts_with_a_local_password')}</p>
            <ErrorNote error={password.error} />
            <form
              className="stack-fields"
              onSubmit={(event) => {
                const data = submitForm(event)
                void password.run(async () => {
                  const newPassword = field(data, 'new')
                  if (newPassword !== field(data, 'confirmPassword'))
                    throw new Error(t('auth.passwords_do_not_match'))
                  await api('/auth/password/change', 'POST', {
                    currentPassword: field(data, 'current'),
                    newPassword,
                  })
                  onEnd()
                })
              }}
            >
              <PasswordField
                label={t('account.current_password')}
                name="current"
                current
              />
              <PasswordField
                label={t('common.new_password')}
                name="new"
                helperText={t('auth.password_requirements')}
              />
              <PasswordField
                label={t('auth.confirm_password')}
                name="confirmPassword"
              />
              <Button
                size="small"
                type="submit"
                variant="outlined"
                disabled={password.busy}
              >
                {t('account.change_password')}
              </Button>
            </form>
          </section>
        )}
      </div>
      {profile.role === 'USER' && (
        <section className="panel settings-card danger-card">
          <h2>{t('account.delete_account')}</h2>
          <p>{t('account.this_deletes_your_account_and_its')}</p>
          <Confirm
            title={t('account.permanently_delete_this_account')}
            confirmEmail={profile.email}
            confirmLabel={t('account.delete_account')}
            danger
            disabled={edit.busy}
            onConfirm={() =>
              edit.run(async () => {
                await api('/users/me', 'DELETE')
                onEnd()
              })
            }
          >
            {t('account.you_ll_lose_access_to_the')}
          </Confirm>
        </section>
      )}
    </>
  )
}

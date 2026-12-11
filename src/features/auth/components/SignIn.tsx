import { useTranslation } from 'react-i18next'
import { useState, type ReactNode } from 'react'
import {
  Alert,
  Button,
  Divider,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import Google from '@mui/icons-material/Google'
import ChevronLeft from '@mui/icons-material/ChevronLeft'
import { login, publicPost } from '../services/session'
import { beginGoogleSignIn, getLoginRedirect } from '../redirect'
import { useGoogleAvailability } from '../hooks/useGoogleAvailability'
import type { Profile } from '../types'
import { AuthLayout } from '../../../layouts/AuthLayout'
import { PasswordField } from '../../../components/PasswordField'
import { field, submitForm, useAction } from '../../../utils/forms'

const modes = {
  '/auth/login': {
    title: 'auth.sign_in_to_console',
    description: 'auth.sign_in_to_manage_your_agents',
    submit: 'auth.sign_in',
  },
  '/auth/register': {
    title: 'auth.create_account',
    description: 'auth.register_description',
    submit: 'auth.create_account',
  },
  '/auth/forgot-password': {
    title: 'auth.forgot_password',
    description: 'auth.enter_your_email_to_receive_a',
    submit: 'auth.send_reset_code',
  },
  '/auth/reset-password': {
    title: 'auth.reset_password',
    description: 'auth.enter_the_code_from_your_email',
    submit: 'auth.save_new_password',
  },
}

function AuthLink({
  href,
  navigate,
  children,
}: {
  href: string
  navigate: (path: string) => void
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      underline="hover"
      variant="body2"
      sx={{ display: 'inline-flex', alignItems: 'center', fontWeight: 700 }}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return
        event.preventDefault()
        navigate(href)
      }}
    >
      {children}
    </Link>
  )
}

export function SignIn({
  path,
  navigate,
  onProfile,
  connectionError,
}: {
  path: string
  navigate: (path: string) => void
  onProfile: (profile: Profile) => void
  connectionError: string
}) {
  const { t } = useTranslation()

  const mode = modes[path as keyof typeof modes] ?? modes['/auth/login']
  const isLogin = mode === modes['/auth/login']
  const isRegister = mode === modes['/auth/register']
  const isForgot = mode === modes['/auth/forgot-password']
  const isReset = mode === modes['/auth/reset-password']
  const action = useAction()
  const [email, setEmail] = useState('')
  const google = useGoogleAvailability()
  const destination = getLoginRedirect()
  const redirectQuery =
    destination === '/' ? '' : '?' + new URLSearchParams({ redirect: destination })
  return (
    <AuthLayout>
      <Stack spacing={1}>
        <Typography
          id="auth-title"
          component="h1"
          variant="h4"
          sx={{ fontWeight: 700, letterSpacing: '-0.035em' }}
        >
          {t(mode.title)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t(mode.description)}
        </Typography>
      </Stack>
      {connectionError && <Alert severity="warning">{connectionError}</Alert>}
      {action.error && <Alert severity="error">{action.error}</Alert>}
      {action.success && <Alert severity="success">{action.success}</Alert>}
      <Stack
        key={path}
        component="form"
        spacing={3}
        onSubmit={(event) => {
          const data = submitForm(event)
          const enteredEmail = field(data, 'email')
          const password = field(data, 'password')
          if (isLogin) {
            void action.run(async () =>
              onProfile(await login(enteredEmail, password)),
            )
          } else if (isRegister) {
            void action.run(async () => {
              if (password !== field(data, 'confirmPassword'))
                throw new Error(t('auth.passwords_do_not_match'))
              await publicPost('/auth/register', {
                email: enteredEmail,
                password,
              })
              setEmail(enteredEmail)
              navigate('/auth/login' + redirectQuery)
            }, t('auth.account_created'))
          } else if (isForgot) {
            void action.run(async () => {
              await publicPost('/auth/password/forgot', {
                email: enteredEmail,
              })
              setEmail(enteredEmail)
              navigate('/auth/reset-password' + redirectQuery)
            }, t('auth.a_reset_code_will_be_emailed'))
          } else {
            void action.run(async () => {
              if (password !== field(data, 'confirmPassword'))
                throw new Error(t('auth.passwords_do_not_match'))
              await publicPost('/auth/password/reset', {
                email: enteredEmail,
                code: field(data, 'code').trim(),
                newPassword: password,
              })
              setEmail(enteredEmail)
              navigate('/auth/login' + redirectQuery)
            }, t('auth.password_changed_you_can_sign_in'))
          }
        }}
      >
        <TextField
          label={t('common.email')}
          type="email"
          name="email"
          defaultValue={email}
          autoComplete="username"
          required
          fullWidth
        />
        {isReset && (
          <TextField
            label={t('auth.reset_code')}
            name="code"
            required
            fullWidth
            autoComplete="one-time-code"
            slotProps={{
              htmlInput: {
                inputMode: 'numeric',
                pattern: '[0-9]{6}',
                maxLength: 6,
              },
            }}
          />
        )}
        {!isForgot && (
          <PasswordField
            label={isReset ? t('common.new_password') : t('auth.password')}
            name="password"
            current={isLogin}
            helperText={!isLogin ? t('auth.password_requirements') : undefined}
            labelAction={
              isLogin && (
                <AuthLink
                  href={'/auth/forgot-password' + redirectQuery}
                  navigate={navigate}
                >
                  {t('auth.forgot_password_201')}
                </AuthLink>
              )
            }
          />
        )}
        {(isRegister || isReset) && (
          <PasswordField
            label={t('auth.confirm_password')}
            name="confirmPassword"
          />
        )}
        <Button
          variant="contained"
          size="large"
          disabled={action.busy}
          type="submit"
          fullWidth
        >
          {t(action.busy ? 'auth.working' : mode.submit)}
        </Button>
      </Stack>
      {isLogin ? (
        <Stack spacing={2}>
          <Divider>
            <Typography component="span" variant="body2" color="text.secondary">
              {t('auth.or')}
            </Typography>
          </Divider>
          <Button
            type="button"
            onClick={beginGoogleSignIn}
            disabled={google !== 'available'}
            startIcon={<Google />}
            fullWidth
            size="large"
            variant="outlined"
            color="inherit"
          >
            {t('auth.sign_in_with_google')}
          </Button>
          {google === 'disabled' && (
            <Alert severity="info">
              {t('auth.google_sign_in_is_unavailable_on')}
            </Alert>
          )}
          {google === 'unreachable' && (
            <Alert severity="warning">
              {t('auth.couldn_t_check_google_sign_in')}
            </Alert>
          )}
          <Stack sx={{ alignItems: 'center' }}>
            <AuthLink
              href={'/auth/register' + redirectQuery}
              navigate={navigate}
            >
              {t('auth.create_account')}
            </AuthLink>
          </Stack>
        </Stack>
      ) : (
        <Stack
          direction="row"
          sx={{
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <AuthLink href={'/auth/login' + redirectQuery} navigate={navigate}>
            <ChevronLeft fontSize="small" aria-hidden="true" />
            {t('auth.back_to_sign_in')}
          </AuthLink>
          {isReset && (
            <AuthLink
              href={'/auth/forgot-password' + redirectQuery}
              navigate={navigate}
            >
              {t('auth.request_another_code')}
            </AuthLink>
          )}
        </Stack>
      )}
    </AuthLayout>
  )
}

import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  TextField,
} from '@mui/material'
import type { SxProps, Theme } from '@mui/material/styles'
import HubOutlined from '@mui/icons-material/HubOutlined'
import Close from '@mui/icons-material/Close'
import ContentCopy from '@mui/icons-material/ContentCopy'
import type { AgentCredentials } from '../features/agents/types'

export function Brand({
  light = false,
  sx,
}: {
  light?: boolean
  sx?: SxProps<Theme>
}) {
  const { t } = useTranslation()

  return (
    <Box
      component="a"
      className={`brand ${light ? 'brand-light' : ''}`}
      href="/"
      aria-label={t('ui.bktraffic_home')}
      sx={sx}
    >
      <span className="brand-icon">
        <HubOutlined fontSize="small" />
      </span>
      <span>
        BK<span>Traffic</span>
      </span>
    </Box>
  )
}

export function Badge({ status, label }: { status: string; label?: string }) {
  const { t } = useTranslation()

  const statusLabels: Record<string, string> = {
    CONNECTED: t('ui.connected'),
    HEALTHY: t('ui.healthy'),
    DEGRADED: t('ui.partial_signal_loss'),
    DISCONNECTED: t('ui.disconnected'),
    NO_SIGNAL: t('ui.no_signal'),
    WAITING: t('ui.waiting_for_data'),
    INACTIVE: t('ui.monitoring_inactive'),
    UNCONFIGURED: t('ui.no_routes'),
    ONLINE: t('ui.routes_registered'),
    OFFLINE: t('ui.ready'),
    DRAFT: t('agents.wizard_draft'),
    PAUSED: t('ui.pause'),
    REVOKED: t('ui.revoked'),
    ACTIVE: t('ui.active'),
    PENDING: t('ui.pending_review'),
    CANCELLED: t('ui.cancelled'),
    EXPIRED: t('ui.expired'),
    SUPERSEDED: t('ui.replaced'),
    REJECTED: t('ui.rejected'),
    SUSPENDED: t('ui.suspended'),
  }

  return (
    <span className={`badge status-${status.toLowerCase()}`}>
      {label ?? statusLabels[status] ?? status}
    </span>
  )
}

export function Empty({
  title,
  children,
  sx,
}: {
  title: string
  children?: ReactNode
  sx?: SxProps<Theme>
}) {
  return (
    <Box className="empty" sx={sx}>
      <HubOutlined />
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </Box>
  )
}

export function ErrorNote({ error }: { error: string }) {
  return error ? (
    <Alert severity="error" className="notice">
      {error}
    </Alert>
  ) : null
}

export function Confirm({
  title,
  children,
  confirmLabel,
  danger,
  onConfirm,
  disabled,
  confirmEmail,
  tabIndex,
}: {
  title: string
  children: ReactNode
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void | Promise<unknown>
  disabled?: boolean
  confirmEmail?: string
  tabIndex?: number
}) {
  const { t } = useTranslation()

  const [open, setOpen] = useState(false)
  const [typedEmail, setTypedEmail] = useState('')
  const emailMatches =
    !confirmEmail ||
    typedEmail.trim().toLowerCase() === confirmEmail.toLowerCase()
  return (
    <>
      <Button
        size="small"
        tabIndex={tabIndex}
        disabled={disabled}
        variant="outlined"
        color={danger ? 'error' : 'inherit'}
        onClick={() => {
          setTypedEmail('')
          setOpen(true)
        }}
      >
        {confirmLabel ?? title}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <DialogContentText>{children}</DialogContentText>
          {confirmEmail && (
            <TextField
              fullWidth
              autoComplete="off"
              label={t('ui.re_enter_your_email_to_confirm')}
              helperText={confirmEmail}
              value={typedEmail}
              onChange={(event) => setTypedEmail(event.target.value)}
              margin="normal"
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button size="small" onClick={() => setOpen(false)}>
            {t('ui.go_back')}
          </Button>
          <Button
            size="small"
            variant="contained"
            disabled={disabled || !emailMatches}
            color={danger ? 'error' : 'primary'}
            onClick={() => {
              setOpen(false)
              void onConfirm()
            }}
          >
            {confirmLabel ?? t('ui.confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export function CredentialsDialog({
  credentials,
  onClose,
}: {
  credentials: AgentCredentials | null
  onClose: () => void
}) {
  return credentials ? (
    <CredentialView credentials={credentials} onClose={onClose} />
  ) : null
}

function CredentialView({
  credentials,
  onClose,
}: {
  credentials: AgentCredentials
  onClose: () => void
}) {
  const { t } = useTranslation()

  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle className="dialog-title">
        {t('ui.agent_api_key')}{' '}
        <IconButton size="small" onClick={onClose} aria-label={t('ui.close')}>
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          {t('ui.this_key_is_shown_only_once')}
        </DialogContentText>
        <dl className="key-meta">
          <dt>{t('ui.agent_id')}</dt>
          <dd>{credentials.agentId}</dd>
        </dl>
        <label htmlFor="agent-key">{t('ui.api_key')}</label>
        <input
          className="secret-input"
          id="agent-key"
          readOnly
          value={credentials.apiKey}
          ref={input}
        />
        {copyFailed && (
          <p className="muted">{t('ui.the_key_is_selected_so_you')}</p>
        )}
      </DialogContent>
      <DialogActions>
        <Button
          size="small"
          startIcon={<ContentCopy />}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(credentials.apiKey)
              setCopied(true)
            } catch {
              input.current?.select()
              setCopyFailed(true)
            }
          }}
        >
          {copied ? t('ui.copied') : t('ui.copy_key')}
        </Button>
        <Button size="small" variant="contained" onClick={onClose}>
          {t('ui.saved')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

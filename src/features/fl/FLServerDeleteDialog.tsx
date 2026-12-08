import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useAction } from '../../utils/forms'
import { deleteFLServer } from './flApi'
import type { FLServer } from './flApi'

export function FLServerDeleteDialog({
  server,
  onClose,
  onDeleted,
}: {
  server: Pick<FLServer, 'serverId' | 'name'>
  onClose: () => void
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const removal = useAction()

  function confirmRemoval() {
    void removal.run(async () => {
      await deleteFLServer(server.serverId)
      onDeleted()
    })
  }

  return (
    <Dialog
      open
      maxWidth="xs"
      fullWidth
      aria-labelledby="fl-delete-title"
      aria-describedby="fl-delete-description"
      onClose={() => {
        if (!removal.busy) onClose()
      }}
    >
      <DialogTitle id="fl-delete-title">{t('fl.delete_server')}</DialogTitle>
      <DialogContent>
        <DialogContentText
          id="fl-delete-description"
          sx={{ overflowWrap: 'anywhere' }}
        >
          {t('fl.delete_server_confirmation', {
            name: server.name,
            id: server.serverId,
          })}
        </DialogContentText>
        {removal.error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {removal.error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button autoFocus disabled={removal.busy} onClick={() => onClose()}>
          {t('fl.cancel_delete')}
        </Button>
        <Button
          variant="contained"
          color="error"
          loading={removal.busy}
          onClick={confirmRemoval}
        >
          {t('fl.delete_action')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

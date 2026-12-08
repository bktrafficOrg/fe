import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  Stack,
  TextField,
} from '@mui/material'
import { FLServerDeployment } from './FLServerDeployment'
import { CopyButton } from '../../components/CopyButton'
import { ErrorNote } from '../../components/ui'
import { api } from '../../services/http'
import { field, submitForm, useAction } from '../../utils/forms'
import { flApiPath } from './flApi'

type RegisteredServer = { serverId: string; name: string; apiKey: string }

export function AddFLServerDialog({
  onClose,
  onCreated,
  onOpen,
}: {
  onClose: () => void
  onCreated: () => void
  onOpen: (id: string) => void
}) {
  const { t } = useTranslation()
  const create = useAction()
  const [server, setServer] = useState<RegisteredServer>()
  return (
    <Dialog
      open
      maxWidth="md"
      fullWidth
      onClose={() => {
        if (!create.busy) onClose()
      }}
    >
      <form
        onSubmit={(event) => {
          const data = submitForm(event)
          const name = field(data, 'name').trim()
          if (!name || server) return
          void create.run(async () => {
            const registered = await api<RegisteredServer>(flApiPath, 'POST', {
              name,
            })
            setServer(registered)
            onCreated()
          })
        }}
      >
        <DialogTitle>
          {t(server ? 'fl.server_created' : 'fl.add_server')}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ pt: 0.5 }}>
            <ErrorNote error={create.error} />
            {server ? (
              <>
                <Alert severity="info">{t('fl.copy_key_once')}</Alert>
                <TextField
                  size="small"
                  label={t('fl.server_id')}
                  value={server.serverId}
                  sx={{ '& input': { fontFamily: 'monospace' } }}
                  slotProps={{
                    input: {
                      readOnly: true,
                      endAdornment: (
                        <InputAdornment position="end">
                          <CopyButton
                            label={t('fl.copy_server_id')}
                            value={server.serverId}
                          />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  size="small"
                  label={t('fl.server_api_key')}
                  value={server.apiKey}
                  sx={{ '& input': { fontFamily: 'monospace' } }}
                  slotProps={{
                    input: {
                      readOnly: true,
                      endAdornment: (
                        <InputAdornment position="end">
                          <CopyButton
                            label={t('fl.copy_key')}
                            value={server.apiKey}
                          />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <FLServerDeployment serverId={server.serverId} apiKey={server.apiKey} />
              </>
            ) : (
              <TextField
                size="small"
                autoFocus
                name="name"
                required
                fullWidth
                label={t('fl.name')}
                disabled={create.busy}
                slotProps={{ htmlInput: { maxLength: 120 } }}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button size="small" disabled={create.busy} onClick={onClose}>
            {t('common.dismiss')}
          </Button>
          {server ? (
            <Button
              size="small"
              variant="contained"
              onClick={() => onOpen(server.serverId)}
            >
              {t('fl.view_edit')}
            </Button>
          ) : (
            <Button
              size="small"
              variant="contained"
              type="submit"
              disabled={create.busy}
            >
              {t('fl.add_server')}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  )
}

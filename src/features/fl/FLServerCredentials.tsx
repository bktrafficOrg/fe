import { useState } from 'react'
import {
  Alert,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { FLServerDeployment } from './FLServerDeployment'
import { CopyButton } from '../../components/CopyButton'
import { Confirm } from '../../components/ui'
import { useAction } from '../../utils/forms'
import { rotateFLKey } from './flApi'

export function FLServerCredentials({ serverId, schemaVersion }: { serverId: string; schemaVersion?: string }) {
  const { t } = useTranslation()
  const [key, setKey] = useState<string>()
  const rotation = useAction()
  const fieldSx = { '& input': { fontFamily: 'monospace' } }
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
        <Typography component="h2" variant="h6">
          {t('fl.api_credentials')}
        </Typography>
        <TextField
          fullWidth
          size="small"
          label={t('fl.server_id')}
          value={serverId}
          sx={fieldSx}
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <CopyButton label={t('fl.copy_server_id')} value={serverId} />
                </InputAdornment>
              ),
            },
          }}
        />
        {key && <Alert severity="warning">{t('fl.copy_key_once')}</Alert>}
        <TextField
          fullWidth
          size="small"
          label={t('fl.server_api_key')}
          value={key ?? 'bktraffic_fl_••••••••••••••••••••••••'}
          sx={fieldSx}
          slotProps={{
            input: {
              readOnly: true,
              endAdornment: key && (
                <InputAdornment position="end">
                  <CopyButton key={key} label={t('fl.copy_key')} value={key} />
                </InputAdornment>
              ),
            },
          }}
        />
        {rotation.error && <Alert severity="error">{rotation.error}</Alert>}
        <Confirm
          title={t('fl.regenerate_key')}
          confirmLabel={t('fl.regenerate_key')}
          disabled={rotation.busy}
          onConfirm={() =>
            rotation.run(async () => {
              setKey((await rotateFLKey(serverId)).apiKey)
            })
          }
        >
          {t('fl.rotate_warning')}
        </Confirm>
        <FLServerDeployment serverId={serverId} apiKey={key} schemaVersion={schemaVersion} />
      </Stack>
    </Paper>
  )
}

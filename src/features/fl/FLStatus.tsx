import { Chip } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { FLServer } from './flApi'

export function VersionChip({
  server,
}: {
  server: Pick<FLServer, 'configVersion' | 'appliedConfigVersion'>
}) {
  const { t } = useTranslation()
  return (
    <Chip
      size="small"
      variant="outlined"
      color={
        server.configVersion === server.appliedConfigVersion
          ? 'default'
          : 'warning'
      }
      label={t('fl.version_value', {
        version: server.configVersion,
        applied: server.appliedConfigVersion,
      })}
    />
  )
}

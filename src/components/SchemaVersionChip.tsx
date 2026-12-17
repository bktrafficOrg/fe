import { Chip, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { flSchemaLabel } from '../utils/trafficModels'

export function SchemaVersionChip({
  version,
  activeVersions,
}: {
  version: string
  activeVersions?: string[]
}) {
  const { t } = useTranslation()
  const mismatch = Boolean(
    activeVersions?.length && !activeVersions.includes(version),
  )
  return (
    <Tooltip
      title={
        mismatch
          ? t('fl.schema_mismatch', { versions: activeVersions?.map(flSchemaLabel).join(', ') })
          : t('fl.schema_version', { version })
      }
      describeChild
    >
      <Chip
        size="small"
        variant="outlined"
        color={mismatch ? 'warning' : 'primary'}
        label={flSchemaLabel(version)}
        tabIndex={mismatch ? 0 : undefined}
        sx={{
          height: 21,
          flexShrink: 0,
          '& .MuiChip-label': {
            px: 0.75,
            maxWidth: 150,
          },
        }}
      />
    </Tooltip>
  )
}

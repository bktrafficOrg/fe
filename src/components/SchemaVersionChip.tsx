import { Chip, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'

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
          ? t('fl.schema_mismatch', { versions: activeVersions?.join(', ') })
          : t('fl.schema_version')
      }
      describeChild
    >
      <Chip
        size="small"
        variant="outlined"
        color={mismatch ? 'warning' : 'primary'}
        label={version}
        tabIndex={mismatch ? 0 : undefined}
        sx={{
          height: 21,
          flexShrink: 0,
          fontFamily: 'monospace',
          '& .MuiChip-label': {
            px: 0.75,
            maxWidth: 150,
          },
        }}
      />
    </Tooltip>
  )
}

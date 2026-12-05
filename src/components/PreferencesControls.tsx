import { IconButton, Stack } from '@mui/material'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import { useTranslation } from 'react-i18next'
import { usePreferences } from '../store/preferences'
import { LanguageSelect } from './LanguageSelect'

export function PreferencesControls({
  spacing = 1,
  size = 'medium',
}: {
  spacing?: number
  size?: 'small' | 'medium'
}) {
  const { mode, toggleMode } = usePreferences()
  const { t } = useTranslation()
  const modeLabel = t(
    mode === 'dark' ? 'preferences.light' : 'preferences.dark',
  )
  const minControlSize = size === 'small' ? 36 : 44
  return (
    <Stack
      direction="row"
      spacing={spacing}
      sx={{
        alignItems: 'center',
        color: 'text.primary',
        '& > button': { minWidth: minControlSize, minHeight: minControlSize },
      }}
    >
      <IconButton
        size={size}
        color="inherit"
        aria-label={modeLabel}
        title={modeLabel}
        onClick={toggleMode}
      >
        {mode === 'dark' ? (
          <LightModeOutlined fontSize={size} />
        ) : (
          <DarkModeOutlined fontSize={size} />
        )}
      </IconButton>
      <LanguageSelect size={size} />
    </Stack>
  )
}

import WorkspacePremiumOutlined from '@mui/icons-material/WorkspacePremiumOutlined'
import { AppBar, Button, Stack, Toolbar, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { AvatarDropdown } from '../components/AvatarDropdown'
import { PreferencesControls } from '../components/PreferencesControls'

export function ConsoleHeader({
  name,
  onUpgradePlan,
  onBackToMap,
  onSettings,
  onLogout,
  loggingOut,
}: {
  name: string
  onUpgradePlan?: () => void
  onBackToMap: () => void
  onSettings: () => void
  onLogout: () => void
  loggingOut: boolean
}) {
  const { t } = useTranslation()

  return (
    <AppBar
      position="static"
      color="transparent"
      elevation={0}
      sx={{
        bgcolor: 'background.paper',
        color: 'text.primary',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Toolbar
        sx={{
          minHeight: { xs: 72, sm: 72 },
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
          px: { xs: 2, sm: 3, lg: 5 },
          py: 0.5,
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          {t('console.bktraffic_console')}
        </Typography>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', ml: 'auto' }}
        >
          {onUpgradePlan && (
            <Button
              color="info"
              size="small"
              variant="outlined"
              startIcon={<WorkspacePremiumOutlined />}
              onClick={onUpgradePlan}
              sx={(theme) => ({
                borderRadius: 1,
                borderColor: 'info.main',
                color:
                  theme.palette.mode === 'dark' ? 'info.light' : 'info.dark',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              })}
            >
              {t('console.upgrade_plan')}
            </Button>
          )}
          <PreferencesControls size="small" />
          <AvatarDropdown
            name={name}
            onBackToMap={onBackToMap}
            onSettings={onSettings}
            onLogout={onLogout}
            disabled={loggingOut}
          />
        </Stack>
      </Toolbar>
    </AppBar>
  )
}

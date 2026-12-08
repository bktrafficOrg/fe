import { Button, Paper, Stack } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { AvatarDropdown } from '../../../components/AvatarDropdown'
import type { Profile } from '../../auth/types'

export function MapTopRightMenu({
  height,
  profile,
  navigate,
  onLogout,
  loggingOut,
}: {
  height: number
  profile: Profile | null
  navigate: (path: string) => void
  onLogout: () => void
  loggingOut: boolean
}) {
  const { t } = useTranslation()
  const isAuthenticated = profile !== null
  const onGuide = () => navigate('/guide')

  return (
    <Stack
      direction="row"
      spacing={1}
      useFlexGap
      sx={{
        gridArea: 'account',
        justifySelf: 'end',
        alignItems: 'center',
      }}
    >
      <Button
        size="small"
        variant="outlined"
        onClick={() =>
          navigate(
            isAuthenticated ? '/console' : '/auth/login?redirect=/console',
          )
        }
        sx={(theme) => ({
          height,
          minWidth: 0,
          borderRadius: '4px',
          px: 1,
          py: 0,
          bgcolor: 'background.paper',
          color: 'primary.main',
          borderColor: 'currentColor',
          '&:hover': {
            bgcolor:
              theme.palette.mode === 'dark' ? 'background.default' : 'grey.100',
            borderColor:
              theme.palette.mode === 'dark' ? 'primary.light' : 'primary.dark',
          },
        })}
      >
        {t('console.console')}
      </Button>
      <Paper elevation={2} sx={{ borderRadius: '50%' }}>
        {isAuthenticated ? (
          <AvatarDropdown
            name={profile.displayName || profile.email}
            onSettings={() => navigate('/console/settings')}
            onLogout={onLogout}
            disabled={loggingOut}
            onGuide={onGuide}
            triggerSize={height}
          />
        ) : (
          <AvatarDropdown
            onSignIn={() => navigate('/auth/login')}
            onRegister={() => navigate('/auth/register')}
            onGuide={onGuide}
            triggerSize={height}
          />
        )}
      </Paper>
    </Stack>
  )
}

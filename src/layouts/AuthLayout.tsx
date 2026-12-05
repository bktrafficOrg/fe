import type { ReactNode } from 'react'
import { Box, Grid, Stack, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import hero from '../assets/traffic-hero.webp'
import { Brand } from '../components/ui'
import { PreferencesControls } from '../components/PreferencesControls'

export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()

  return (
    <Grid container sx={{ minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Grid
        aria-hidden="true"
        size={{ xs: 0, md: 6, lg: 7 }}
        sx={{
          display: { xs: 'none', md: 'flex' },
          alignItems: 'flex-end',
          p: { md: 6, lg: 8 },
          bgcolor: 'grey.900',
          backgroundImage: `linear-gradient(180deg, transparent 42%, #101516ed), url("${hero}")`,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
        }}
      >
        <Typography
          sx={{
            maxWidth: '13ch',
            color: 'common.white',
            fontFamily: 'Georgia, serif',
            fontSize: { md: '2.75rem', lg: '3.5rem' },
            lineHeight: 1.1,
            letterSpacing: '-0.035em',
          }}
        >
          {t('authlayout.from_edge_devices_to_road_coverage')}
        </Typography>
      </Grid>
      <Grid
        component="main"
        size={{ xs: 12, md: 6, lg: 5 }}
        sx={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 3, sm: 5 },
          py: { xs: 10, sm: 12 },
          color: 'text.primary',
        }}
      >
        <Box
          component="header"
          sx={{
            position: 'absolute',
            insetInline: 0,
            top: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: { xs: 2, sm: 3 },
            py: { xs: 2, sm: 3 },
          }}
        >
          <Brand />
          <PreferencesControls spacing={2} />
        </Box>
        <Stack
          component="section"
          aria-labelledby="auth-title"
          spacing={3}
          sx={{ width: '100%', maxWidth: '28rem' }}
        >
          {children}
        </Stack>
      </Grid>
    </Grid>
  )
}

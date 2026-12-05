import type { ReactNode } from 'react'
import { Box, Paper, Stack, Typography } from '@mui/material'

export function ConsoleStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: ReactNode
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'flex-start', md: 'center' },
        gap: 1,
        p: { xs: 1.25, sm: 2 },
        bgcolor: 'var(--panel)',
        borderColor: 'var(--line)',
      }}
    >
      <Box
        aria-hidden="true"
        sx={(theme) => ({
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          width: 28,
          height: 28,
          borderRadius: 0.75,
          color: 'primary.main',
          bgcolor: theme.alpha(theme.palette.primary.main, 0.1),
          '& svg': { fontSize: 16 },
        })}
      >
        {icon}
      </Box>
      <Stack
        spacing={0.25}
        sx={{
          minWidth: 0,
          flex: 1,
          justifyContent: { xs: 'space-between', md: 'center' },
        }}
      >
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            fontSize: { xs: '0.8125rem', sm: '0.875rem' },
            lineHeight: 1.25,
          }}
        >
          {label}
        </Typography>
        <Typography
          variant="h5"
          component="p"
          sx={{
            fontWeight: 700,
            fontSize: { xs: '1.125rem', sm: '1.5rem' },
            overflowWrap: 'anywhere',
          }}
        >
          {value}
        </Typography>
      </Stack>
    </Paper>
  )
}

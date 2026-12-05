import { useEffect, useState } from 'react'
import Search from '@mui/icons-material/Search'
import {
  Alert,
  CircularProgress,
  IconButton,
  InputBase,
  Paper,
  Stack,
} from '@mui/material'
import type { SxProps, Theme } from '@mui/material/styles'
import { useMap } from 'react-leaflet'
import { useTranslation } from 'react-i18next'
import { useGeocode, type PlacePosition } from '../hooks/useGeocode'

export function FlyToPlace({ position }: { position: PlacePosition | null }) {
  const map = useMap()
  useEffect(() => {
    if (position) map.flyTo(position, 14)
  }, [map, position])
  return null
}

export function PlaceSearch({
  onPlace,
  disabled,
  sx,
}: {
  onPlace: (position: PlacePosition) => void
  disabled?: boolean
  sx?: SxProps<Theme>
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const { status, search, reset } = useGeocode()
  const busy = status === 'loading'

  return (
    <Stack spacing={0.75} sx={sx}>
      <Paper
        component="form"
        role="search"
        aria-busy={busy}
        sx={(theme) => ({
          display: 'flex',
          alignItems: 'center',
          height: 36,
          p: '2px 8px 2px 10px',
          border: 1,
          borderColor: 'divider',
          borderRadius: 8,
          backgroundImage: 'none',
          bgcolor: theme.alpha(theme.palette.background.paper, 0.92),
          backdropFilter: 'blur(10px)',
          boxShadow: 2,
        })}
        onSubmit={(event) => {
          event.preventDefault()
          if (disabled || busy || !query.trim()) return
          void search(query).then((position) => {
            if (position) onPlace(position)
          })
        }}
      >
        <InputBase
          value={query}
          disabled={disabled}
          placeholder={t('traffic_map.search_placeholder')}
          inputProps={{
            'aria-label': t('traffic_map.search_placeholder'),
            maxLength: 200,
          }}
          onChange={(event) => {
            setQuery(event.target.value)
            reset()
          }}
          sx={{ flex: 1, minWidth: 0, fontSize: '0.875rem' }}
        />
        <IconButton
          type="submit"
          size="small"
          aria-label={t('traffic_map.search')}
          disabled={disabled || busy || !query.trim()}
        >
          {busy ? (
            <CircularProgress
              size={18}
              aria-label={t('traffic_map.search_loading')}
            />
          ) : (
            <Search fontSize="small" />
          )}
        </IconButton>
      </Paper>
      {(status === 'missing' || status === 'failed') && (
        <Alert
          severity={status === 'missing' ? 'info' : 'error'}
          sx={{
            py: 0,
            px: 1,
            '& .MuiAlert-message': { py: 0.5, typography: 'body2' },
          }}
        >
          {t(
            status === 'missing'
              ? 'traffic_map.search_miss'
              : 'traffic_map.search_error',
          )}
        </Alert>
      )}
    </Stack>
  )
}

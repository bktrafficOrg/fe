import { useEffect, useState } from 'react'
import Search from '@mui/icons-material/Search'
import {
  Alert,
  Autocomplete,
  Box,
  CircularProgress,
  IconButton,
  InputAdornment,
  ListSubheader,
  TextField,
  Stack,
  Typography,
} from '@mui/material'
import type { SxProps, Theme } from '@mui/material/styles'
import { Circle, CircleMarker, Tooltip as MapTooltip, useMap } from 'react-leaflet'
import { useTranslation } from 'react-i18next'
import { useGeocode, type PlacePosition } from '../hooks/useGeocode'
import {
  getSuggestionPosition,
  readRecentPlaces,
  rememberPlace,
  usePlaceSuggestions,
  type PlaceSuggestion,
} from '../hooks/usePlaceSuggestions'

export interface PlaceTarget {
  position: PlacePosition
  currentLocation?: boolean
}

export function FlyToPlace({
  target,
  currentPosition,
  accuracy,
  nearbyPosition,
}: {
  target: PlaceTarget | null
  currentPosition: PlacePosition | null
  accuracy?: number
  nearbyPosition?: PlacePosition
}) {
  const currentLocationZoom = 15
  const map = useMap()
  const { t } = useTranslation()
  useEffect(() => {
    if (!target) return
    if (target.currentLocation && nearbyPosition) {
      map.flyToBounds([target.position, nearbyPosition], {
        paddingTopLeft: [48, 140],
        paddingBottomRight: [48, 130],
        maxZoom: currentLocationZoom,
      })
    } else {
      map.flyTo(target.position, target.currentLocation ? currentLocationZoom : 14)
    }
  }, [map, nearbyPosition, target])
  return currentPosition ? (
    <>
      {accuracy !== undefined && accuracy <= 2000 && (
        <Circle
          center={currentPosition}
          radius={accuracy}
          interactive={false}
          pathOptions={{ color: '#1976d2', weight: 1, opacity: 0.4, fillOpacity: 0.12 }}
        />
      )}
      <CircleMarker
        pane="markerPane"
        center={currentPosition}
        radius={8}
        pathOptions={{ color: '#fff', weight: 2, fillColor: '#1976d2', fillOpacity: 1 }}
      >
        <MapTooltip>{t('traffic_map.my_location')}</MapTooltip>
      </CircleMarker>
    </>
  ) : null
}

export function PlaceSearch({
  onPlace,
  near,
  disabled,
  sx,
}: {
  onPlace: (target: PlaceTarget) => void
  near?: PlacePosition
  disabled?: boolean
  sx?: SxProps<Theme>
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const { status, search, reset } = useGeocode()
  const busy = status === 'loading'

  const [recent, setRecent] = useState(readRecentPlaces)
  const [editing, setEditing] = useState(false)
  const { options, loading } = usePlaceSuggestions(editing && !disabled ? query : '', near)

  function select(value: string | PlaceSuggestion) {
    const label = (typeof value === 'string' ? value : value.label).trim()
    if (!label || disabled) return
    const option = typeof value === 'string'
      ? { id: `query:${label.toLowerCase()}`, label, subLabel: '' }
      : value
    setQuery(label)
    setEditing(false)
    setRecent(rememberPlace(option, recent))
    reset()

    const position = getSuggestionPosition(option.id)
    if (position) {
      onPlace({ position })
      return
    }
    void search(label).then((resolved) => {
      if (resolved) onPlace({ position: resolved })
    })
  }

  return (
    <Stack spacing={0.75} sx={sx} role="search" aria-busy={busy}>
      <Autocomplete
        freeSolo
        openOnFocus
        blurOnSelect
        disabled={disabled}
        size="small"
        value={null}
        inputValue={query}
        options={query.trim() ? options : recent}
        loading={loading}
        loadingText={t('traffic_map.search_loading')}
        filterOptions={(items) => items}
        getOptionKey={(option) => typeof option === 'string' ? option : option.id}
        getOptionLabel={(option) => typeof option === 'string' ? option : option.label}
        onOpen={() => {
          const stored = readRecentPlaces()
          if (stored.length) setRecent(stored)
        }}
        onInputChange={(_, value, reason) => {
          if (reason !== 'input') return
          setQuery(value)
          setEditing(true)
          reset()
        }}
        onChange={(event, value, reason) => {
          if (reason === 'createOption') event.preventDefault()
          if (value !== null) select(value)
        }}
        renderOption={({ key, ...props }, option, { index }) => (
          <Box component="li" key={key} {...props} sx={{ flexDirection: 'column', alignItems: 'stretch !important' }}>
            {!query.trim() && index === 0 && (
              <ListSubheader component="div" disableGutters disableSticky sx={{ lineHeight: 2 }}>
                {t('traffic_map.recent_searches')}
              </ListSubheader>
            )}
            <Stack sx={{ minWidth: 0 }}>
              <Typography variant="body2">{option.label}</Typography>
              {option.subLabel && (
                <Typography variant="caption" color="text.secondary">
                  {option.subLabel}
                </Typography>
              )}
            </Stack>
          </Box>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={t('traffic_map.search_placeholder')}
            slotProps={{
              ...params.slotProps,
              htmlInput: {
                ...params.slotProps.htmlInput,
                'aria-label': t('traffic_map.search_placeholder'),
                maxLength: 200,
              },
              input: {
                ...params.slotProps.input,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label={t('traffic_map.search')}
                      disabled={disabled || busy || !query.trim()}
                      onClick={() => select(query)}
                    >
                      {busy ? <CircularProgress size={18} /> : <Search fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            sx={(theme) => ({
              '& .MuiOutlinedInput-root': {
                height: 36,
                borderRadius: 8,
                bgcolor: theme.alpha(theme.palette.background.paper, 0.92),
                backdropFilter: 'blur(10px)',
                fontSize: '0.875rem',
                boxShadow: 2,
              },
            })}
          />
        )}
      />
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

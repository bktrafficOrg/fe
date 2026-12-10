import { useEffect, useId, useRef, useState } from 'react'
import SaveOutlined from '@mui/icons-material/SaveOutlined'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  LinearProgress,
  Slider,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { latLngBounds, type LatLng } from 'leaflet'
import { MapContainer, Polyline, TileLayer, useMapEvents } from 'react-leaflet'
import { useTranslation } from 'react-i18next'
import 'leaflet/dist/leaflet.css'
import { api, ApiError } from '../../../services/http'
import { useAction } from '../../../utils/forms'
import {
  initialCenter,
  voyagerAttribution,
  useBasemap,
} from '../../map/basemap'
import { FlyToPlace, PlaceSearch, type PlaceTarget } from '../../map/components/PlaceSearch'
import { CurrentLocationControl } from '../../map/components/CurrentLocationControl'
import type { Location } from '../../map/hooks/currentLocation'
import { useCurrentLocation } from '../../map/hooks/useCurrentLocation'
import type { NamedRoute } from '../types'

type Position = [number, number]
type RoadSuggestion = { path: Position[]; freeFlowSpeed?: number }

function isPosition(value: unknown): value is Position {
  if (!Array.isArray(value) || value.length !== 2) return false
  const [lat, lng] = value
  return (
    typeof lat === 'number' &&
    Math.abs(lat) <= 90 &&
    typeof lng === 'number' &&
    Math.abs(lng) <= 180
  )
}

function hasDistinctPoints(positions: Position[]) {
  const first = positions[0]
  return Boolean(
    first &&
    positions.some(([lat, lng]) => lat !== first[0] || lng !== first[1]),
  )
}

function RoadPicker({
  polyline,
  onPick,
}: {
  polyline: Position[]
  onPick: (point: LatLng) => void
}) {
  const map = useMapEvents({ click: ({ latlng }) => onPick(latlng) })

  useEffect(() => {
    if (polyline.length > 1) {
      map.fitBounds(latLngBounds(polyline), { padding: [24, 24], maxZoom: 18 })
    }
  }, [map, polyline])

  return null
}

export function NodeRegistrationModal({
  center = initialCenter,
  needsKey,
  title,
  confirmLabel,
  initialSegment,
  onClose,
  onSave,
}: {
  center?: Position
  needsKey?: boolean
  title?: string
  confirmLabel?: string
  initialSegment?: {
    path: Position[]
    nodeName?: string
    freeFlowSpeed?: number | null
  }
  onClose: () => void
  onSave: (segment: NamedRoute & { freeFlowSpeed: number }) => Promise<void>
}) {
  const { t } = useTranslation()
  const basemap = useBasemap()
  const titleId = useId()
  const speedLabelId = useId()
  const speedDescriptionId = useId()
  const request = useRef<AbortController | null>(null)
  const initialPath = initialSegment?.path ?? []
  const [originalPolyline, setOriginalPolyline] = useState(initialPath)
  const [nodeName, setNodeName] = useState(initialSegment?.nodeName ?? '')
  const [place, setPlace] = useState<PlaceTarget | null>(null)
  const location = useCurrentLocation()
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null)
  const [range, setRange] = useState<[number, number]>([
    0,
    Math.max(0, initialPath.length - 1),
  ])
  const [tomtomSuggestedSpeed, setTomtomSuggestedSpeed] = useState<number>()
  const [freeFlowSpeed, setFreeFlowSpeed] = useState(
    initialSegment?.freeFlowSpeed?.toString() ?? '',
  )
  const [loading, setLoading] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const save = useAction()
  const [start, end] = range
  const trimmedPolyline = originalPolyline.slice(start, end + 1)
  const validSegment = hasDistinctPoints(trimmedPolyline)
  const trimmedName = nodeName.trim()
  const validName = trimmedName.length > 0 && trimmedName.length <= 100
  const speed = Number(freeFlowSpeed)
  const validSpeed = Number.isFinite(speed) && speed > 0

  useEffect(() => () => request.current?.abort(), [])

  async function pickRoad({ lat, lng }: Pick<LatLng, 'lat' | 'lng'>) {
    if (save.busy) return

    request.current?.abort()
    const lookup = new AbortController()
    request.current = lookup
    setLoading(true)
    setLookupError('')

    try {
      const segment = await api<RoadSuggestion>(
        '/topology/snap-to-road',
        'GET',
        undefined,
        {
          params: { lat, lng, details: 'true' },
          signal: lookup.signal,
        },
      )
      if (lookup.signal.aborted) return

      const polyline = segment?.path
      if (
        !Array.isArray(polyline) ||
        !polyline.every(isPosition) ||
        !hasDistinctPoints(polyline)
      ) {
        setLookupError('agents.builder_no_segment')
        return
      }
      setOriginalPolyline(polyline)
      setRange([0, polyline.length - 1])
      const suggested = segment.freeFlowSpeed
      setTomtomSuggestedSpeed(suggested)
      if (suggested !== undefined) {
        setFreeFlowSpeed(String(suggested))
      } else if (tomtomSuggestedSpeed !== undefined) {
        setFreeFlowSpeed((current) =>
          current === String(tomtomSuggestedSpeed) ? '' : current,
        )
      }
    } catch (error) {
      if (lookup.signal.aborted) return
      setLookupError(
        error instanceof ApiError && error.status === 403
          ? 'agents.builder_forbidden'
          : 'agents.builder_lookup_failed',
      )
    } finally {
      if (!lookup.signal.aborted) setLoading(false)
    }
  }

  function saveSegment() {
    if (!loading && !save.busy && validSegment && validName && validSpeed) {
      void save.run(async () => {
        await onSave({
          path: trimmedPolyline,
          nodeName: trimmedName,
          freeFlowSpeed: speed,
        })
        onClose()
      })
    }
  }

  return (
    <Dialog
      open
      onClose={save.busy ? undefined : onClose}
      maxWidth="md"
      fullWidth
      aria-labelledby={titleId}
    >
      <DialogTitle id={titleId}>
        {title ?? t('agents.register_device_routes')}
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body2">
            {t('agents.builder_instruction')}
          </Typography>
          {needsKey && (
            <Alert severity="info">
              {t('agents.register_routes_to_receive_a_new')}
            </Alert>
          )}
          {basemap && !basemap.url && (
            <Alert severity="warning">
              {t(
                basemap.error
                  ? 'traffic_map.basemap_load_failed'
                  : 'traffic_map.basemap_unavailable',
              )}
            </Alert>
          )}
          <Box
            role="region"
            aria-label={t('agents.builder_map')}
            aria-busy={loading}
            sx={{
              position: 'relative',
              isolation: 'isolate',
              height: { xs: 280, sm: 400 },
              width: '100%',
              overflow: 'hidden',
              borderRadius: 2,
              boxShadow: 2,
              mt: 2,
              '& .leaflet-container': {
                width: '100%',
                height: '100%',
                fontFamily: 'inherit',
                bgcolor: 'background.default',
                cursor: 'crosshair',
              },
            }}
          >
            <MapContainer center={center} zoom={13} maxZoom={20}>
              {basemap?.url && (
                <TileLayer
                  url={basemap.url}
                  attribution={voyagerAttribution}
                  maxZoom={20}
                />
              )}
              <RoadPicker
                polyline={originalPolyline}
                onPick={(point) => void pickRoad(point)}
              />
              <FlyToPlace
                target={place}
                currentPosition={currentLocation?.position ?? null}
                accuracy={currentLocation?.accuracy}
              />
              {validSegment && (
                <Polyline
                  positions={trimmedPolyline}
                  pathOptions={{ color: '#2196f3', weight: 5 }}
                />
              )}
            </MapContainer>
            <PlaceSearch
              disabled={save.busy}
              near={currentLocation?.position}
              onPlace={(target) => {
                location.cancel()
                setPlace(target)
                request.current?.abort()
                setLoading(false)
                setLookupError('')
              }}
              sx={{
                position: 'absolute',
                top: 10,
                right: 10,
                zIndex: 1000,
                width: 'min(280px, calc(100% - 64px))',
              }}
            />
            <Box sx={{ position: 'absolute', right: 12, bottom: 24, zIndex: 1000 }}>
              <CurrentLocationControl
                active={Boolean(place?.currentLocation)}
                loading={location.busy}
                disabled={save.busy}
                error={location.error}
                onDismissError={location.cancel}
                onLocate={() => location.locate((found) => {
                  setPlace({ position: found.position, currentLocation: true })
                  setCurrentLocation(found)
                  const [lat, lng] = found.position
                  void pickRoad({ lat, lng })
                })}
              />
            </Box>
            {loading && (
              <LinearProgress
                aria-label={t('agents.builder_loading')}
                sx={{ position: 'absolute', inset: '0 0 auto', zIndex: 1000 }}
              />
            )}
          </Box>
          {lookupError && <Alert severity="error">{t(lookupError)}</Alert>}
          {originalPolyline.length > 1 && (
            <Box sx={{ px: 1 }}>
              <Typography variant="subtitle2">
                {t('agents.builder_trim')}
              </Typography>
              <Slider
                size="small"
                min={0}
                max={originalPolyline.length - 1}
                step={1}
                value={range}
                disabled={loading || save.busy}
                disableSwap
                valueLabelDisplay="auto"
                valueLabelFormat={(index) => index + 1}
                getAriaLabel={(thumb) =>
                  t(thumb === 0 ? 'agents.builder_start' : 'agents.builder_end')
                }
                getAriaValueText={(index) => String(index + 1)}
                onChange={(_, [nextStart, nextEnd], thumb) => {
                  setRange(
                    thumb === 0
                      ? [Math.min(nextStart, nextEnd - 1), nextEnd]
                      : [nextStart, Math.max(nextEnd, nextStart + 1)],
                  )
                }}
              />
              {!validSegment && (
                <Typography variant="body2" color="error">
                  {t('agents.builder_distinct_points')}
                </Typography>
              )}
            </Box>
          )}
          <TextField
            name="nodeName"
            label={t('agents.wizard_new_node_name')}
            size="small"
            required
            value={nodeName}
            disabled={save.busy}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            onChange={(event) => setNodeName(event.target.value)}
            sx={{ mx: 1 }}
          />
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { sm: 'center' }, px: 1 }}
          >
            <Box sx={{ flex: 1 }}>
              <Typography id={speedLabelId} variant="subtitle2">
                {t('agents.builder_free_flow_speed')}
              </Typography>
              <Typography
                id={speedDescriptionId}
                variant="body2"
                color="text.secondary"
              >
                {t('agents.builder_free_flow_description')}
              </Typography>
            </Box>
            {tomtomSuggestedSpeed !== undefined && (
              <Chip
                size="small"
                variant="outlined"
                label={t('agents.builder_tomtom_speed', {
                  speed: tomtomSuggestedSpeed,
                })}
                disabled={loading || save.busy}
                onClick={() => setFreeFlowSpeed(String(tomtomSuggestedSpeed))}
                sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
              />
            )}
            <TextField
              name="freeFlowSpeed"
              type="number"
              size="small"
              required
              value={freeFlowSpeed}
              disabled={loading || save.busy}
              error={freeFlowSpeed !== '' && !validSpeed}
              onChange={(event) => setFreeFlowSpeed(event.target.value)}
              slotProps={{
                htmlInput: {
                  'aria-labelledby': speedLabelId,
                  'aria-describedby': speedDescriptionId,
                  min: 0,
                  step: 'any',
                },
                input: {
                  endAdornment: (
                    <InputAdornment position="end">km/h</InputAdornment>
                  ),
                },
              }}
              sx={{ width: { xs: '100%', sm: 140 } }}
            />
          </Stack>
          {save.error && <Alert severity="error">{save.error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button size="small" onClick={onClose} disabled={save.busy}>
          {t('common.dismiss')}
        </Button>
        <Button
          size="small"
          variant="contained"
          startIcon={<SaveOutlined />}
          onClick={saveSegment}
          disabled={
            loading || save.busy || !validSegment || !validName || !validSpeed
          }
        >
          {confirmLabel ?? t('agents.builder_save')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

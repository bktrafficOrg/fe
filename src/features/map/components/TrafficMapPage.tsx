import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import HubOutlined from '@mui/icons-material/HubOutlined'
import Add from '@mui/icons-material/Add'
import Remove from '@mui/icons-material/Remove'
import {
  Alert,
  Box,
  Divider,
  IconButton,
  MenuItem,
  TextField,
  Paper,
  Snackbar,
  Stack,
  Tooltip as MuiTooltip,
  Typography,
} from '@mui/material'
import type { Theme } from '@mui/material/styles'
import type { Map as LeafletMap } from 'leaflet'
import {
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
} from 'react-leaflet'
import { useTranslation } from 'react-i18next'
import 'leaflet/dist/leaflet.css'
import { formatDate } from '../../../utils/format'
import type { AgentModelId } from '../../agents/types'
import type { Profile } from '../../auth/types'
import { positronTiles, useBasemap, voyagerAttribution } from '../basemap'
import {
  type TrafficLevel,
  type TrafficPosition,
  useTrafficForecast,
} from '../hooks/useTrafficForecast'
import { useCurrentLocation } from '../hooks/useCurrentLocation'
import type { Location } from '../hooks/currentLocation'
import { nearestTrafficNode, type SelectedTrafficNode } from '../nearestTrafficNode'
import { CurrentLocationControl } from './CurrentLocationControl'
import { MapTopRightMenu } from './MapTopRightMenu'
import { FlyToPlace, PlaceSearch, type PlaceTarget } from './PlaceSearch'
import { TimeHorizonSlider } from './TimeHorizonSlider'
import { trafficColors, trafficLineStyle } from '../traffic-style'
import { defaultModelId, forecastBucketMs, forecastTargetTime, observedBucketStart } from '../forecastHorizons'

const widget = { position: 'absolute', zIndex: 1000 } as const
const cityCenter: TrafficPosition = [10.7785, 106.6725]
const cityZoom = 14
const toolbarHeight = 36
const compactAlert = {
  py: 0,
  px: 1.25,
  '& .MuiAlert-icon': { fontSize: 18, mr: 0.75, py: 0.5 },
  '& .MuiAlert-message': { py: 0.5, typography: 'body2' },
} as const

const glassSurface = (theme: Theme) => ({
  color: 'text.primary',
  bgcolor:
    theme.palette.mode === 'dark'
      ? 'rgba(20, 24, 27, 0.88)'
      : 'rgba(255, 255, 255, 0.86)',
  backdropFilter: 'blur(10px)',
  backgroundImage: 'none',
  border: 1,
  borderColor: 'divider',
  borderRadius: 2,
  boxShadow: 3,
})

function MapZoomControls({ map }: { map: LeafletMap }) {
  const { t } = useTranslation()
  const [zoom, setZoom] = useState(() => map.getZoom())

  useEffect(() => {
    const updateZoom = () => setZoom(map.getZoom())
    map.on('zoomend', updateZoom)
    return () => {
      map.off('zoomend', updateZoom)
    }
  }, [map])

  return (
    <Paper
      sx={[
        glassSurface,
        {
          borderRadius: 2.5,
          p: 0,
          pointerEvents: 'auto',
        },
      ]}
    >
      <Stack>
        <IconButton
          size="small"
          aria-label={t('traffic_map.zoom_in')}
          disabled={zoom >= map.getMaxZoom()}
          onClick={() => map.zoomIn()}
        >
          <Add fontSize="small" />
        </IconButton>
        <Divider />
        <IconButton
          size="small"
          aria-label={t('traffic_map.zoom_out')}
          disabled={zoom <= map.getMinZoom()}
          onClick={() => map.zoomOut()}
        >
          <Remove fontSize="small" />
        </IconButton>
      </Stack>
    </Paper>
  )
}

export default function TrafficMapPage({
  profile,
  navigate,
  onLogout,
  loggingOut,
  logoutError,
}: {
  profile: Profile | null
  navigate: (path: string) => void
  onLogout: () => void
  loggingOut: boolean
  logoutError: string
}) {
  const { t, i18n } = useTranslation()
  const basemap = useBasemap(positronTiles)
  const [map, setMap] = useState<LeafletMap | null>(null)
  const [modelId, setModelId] = useState<AgentModelId>(defaultModelId)
  const modelLabels: Record<AgentModelId, string> = {
    'lstm-v1': t('agents.wizard_model_v1'),
    'gcn-lstm-v2': t('agents.wizard_model_v2'),
  }
  const [selection, setSelection] = useState<{ minutes: number; targetTimeMs: number }>(() => ({
    minutes: 0,
    targetTimeMs: observedBucketStart(Date.now()),
  }))
  const [place, setPlace] = useState<PlaceTarget | null>(null)
  const { locate, cancel, busy: locating, error: locationError } = useCurrentLocation()
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null)
  const [pendingLocation, setPendingLocation] = useState<TrafficPosition>()
  const [locationFocused, setLocationFocused] = useState(false)
  const [noNearbyNode, setNoNearbyNode] = useState(false)
  const [selectedNode, setSelectedNode] = useState<SelectedTrafficNode | null>(null)
  const [nearbyPosition, setNearbyPosition] = useState<TrafficPosition>()
  const observed = selection.minutes === 0
  const observationMinutes = forecastBucketMs(modelId) / 60_000
  const { forecast, loading, error } = useTrafficForecast(
    selection.targetTimeMs, observed, modelId,
  )
  const routes = useMemo(() => (forecast?.data ?? []).flatMap((row) =>
    row.polyline && row.polyline.length >= 2 &&
    row.level !== 'no_data' && row.agentCount > 0 &&
    typeof row.speedKmh === 'number' && Number.isFinite(row.speedKmh)
      ? [{ ...row, polyline: row.polyline, speedKmh: row.speedKmh }]
      : [],
  ), [forecast])

  const focusNearestNode = useCallback((position: TrafficPosition) => {
    const nearby = nearestTrafficNode(position, routes)
    setSelectedNode(nearby)
    setNearbyPosition(nearby?.position)
    setNoNearbyNode(!nearby)
  }, [routes])

  useEffect(() => {
    if (!pendingLocation || !forecast) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      focusNearestNode(pendingLocation)
      setPendingLocation(undefined)
    })
    return () => { active = false }
  }, [focusNearestNode, forecast, pendingLocation])

  useEffect(() => {
    if (!map) return
    const timer = window.setTimeout(() => {
      locate((found) => {
        setCurrentLocation(found)
        setPlace({ position: found.position, currentLocation: true })
        setLocationFocused(true)
      }, { automatic: true })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [map, locate])

  useEffect(() => {
    if (!map) return
    const stopFocus = () => {
      cancel()
      setLocationFocused(false)
      setPendingLocation(undefined)
    }
    map.on('dragstart', stopFocus)
    return () => { map.off('dragstart', stopFocus) }
  }, [map, cancel])

  function locateManually() {
    locate((found) => {
      setCurrentLocation(found)
      setPlace({ position: found.position, currentLocation: true })
      setLocationFocused(true)
      setNoNearbyNode(false)
      setSelectedNode(null)
      setNearbyPosition(undefined)
      setPendingLocation(found.position)
    })
  }

  const speedFormat = new Intl.NumberFormat(i18n.resolvedLanguage, {
    maximumFractionDigits: 1,
  })
  const ratioFormat = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'percent',
    maximumFractionDigits: 2,
  })
  const thresholds = forecast?.thresholds
  const legend =
    thresholds &&
    ([
      {
        level: 'free_flow',
        range: `≥ ${ratioFormat.format(thresholds.free_flow)}`,
      },
      {
        level: 'slow',
        range: `${ratioFormat.format(thresholds.slow)} – < ${ratioFormat.format(thresholds.free_flow)}`,
      },
      {
        level: 'congested',
        range: `${ratioFormat.format(thresholds.congested)} – < ${ratioFormat.format(thresholds.slow)}`,
      },
      { level: 'jam', range: `< ${ratioFormat.format(thresholds.congested)}` },
    ] satisfies { level: TrafficLevel; range: string }[])

  return (
    <Box
      component="main"
      aria-label={t('traffic_map.title')}
      sx={{
        position: 'relative',
        isolation: 'isolate',
        height: '100dvh',
        width: '100%',
        overflow: 'hidden',
        bgcolor: 'background.default',
        '& .leaflet-shell': { position: 'absolute', inset: 0 },
        '& .leaflet-container': {
          fontFamily: 'inherit',
          height: '100%',
          width: '100%',
          bgcolor: 'background.default',
        },
      }}
    >
      <Box className="leaflet-shell">
        <MapContainer
          ref={setMap}
          center={cityCenter}
          zoom={cityZoom}
          minZoom={0}
          maxZoom={20}
          zoomControl={false}
        >
          {basemap?.url && (
            <TileLayer
              url={basemap.url}
              attribution={voyagerAttribution}
              maxZoom={20}
            />
          )}
          <FlyToPlace
            target={place}
            currentPosition={currentLocation?.position ?? null}
            accuracy={currentLocation?.accuracy}
            nearbyPosition={nearbyPosition}
          />
          {routes.map(
            ({
              nodeId,
              nodeName,
              polyline,
              level,
              speedKmh,
              speedRatio,
              horizonMinutes,
              agentCount,
              stale,
              disputed,
              bucketStart,
            }) => {
              const active = selectedNode?.nodeId === nodeId
              const style = trafficLineStyle(level, stale, disputed)
              const details = (
                <>
                  <strong>{nodeName?.trim() || nodeId}</strong>
                  <div>{t(`traffic_map.level.${level}`)}</div>
                  <div>
                    {observed
                      ? t('traffic_map.tooltip_real', { minutes: observationMinutes })
                      : t('traffic_map.tooltip_pred', {
                          minutes: selection.minutes,
                        })}
                  </div>
                  <div>
                    {t('traffic_map.speed', { value: speedFormat.format(speedKmh) })}
                  </div>
                  {speedRatio !== null && (
                    <div>
                      {t('traffic_map.speed_ratio', {
                        value: ratioFormat.format(speedRatio),
                      })}
                    </div>
                  )}
                  {horizonMinutes !== null && (
                    <div>
                      {t('traffic_map.horizon', {
                        value: speedFormat.format(horizonMinutes),
                      })}
                    </div>
                  )}
                  <div>
                    {t('traffic_map.agent_count', { value: agentCount })}
                  </div>
                  {disputed && <div>{t('traffic_map.disputed')}</div>}
                  {observed && bucketStart && (
                    <div>{t('traffic_map.observed_bucket', { time: formatDate(bucketStart) })}</div>
                  )}
                  {stale && <div>{t(observed ? 'traffic_map.observed_fallback' : 'traffic_map.stale', { minutes: observationMinutes })}</div>}
                </>
              )
              return (
                <Fragment key={nodeId}>
                  <Polyline
                    positions={polyline}
                    pathOptions={active ? { ...style, weight: (style.weight ?? 5) + 4, opacity: 1 } : style}
                    eventHandlers={{
                      click: ({ latlng }) => {
                        cancel()
                        setPendingLocation(undefined)
                        setLocationFocused(false)
                        setNoNearbyNode(false)
                        setSelectedNode({ nodeId, position: [latlng.lat, latlng.lng] })
                      },
                    }}
                  >
                    {!active && <Tooltip sticky>{details}</Tooltip>}
                  </Polyline>
                  {active && (
                    <Popup
                      position={selectedNode.position}
                      autoPan={false}
                      eventHandlers={{
                        remove: () => setSelectedNode((previous) =>
                          previous === selectedNode ? null : previous),
                      }}
                    >
                      {details}
                    </Popup>
                  )}
                </Fragment>
              )
            },
          )}
        </MapContainer>
      </Box>
      <Box
        sx={{
          ...widget,
          top: 16,
          insetInline: 16,
          display: 'grid',
          gridTemplateAreas: {
            xs: '"brand account" "search search"',
            sm: '"brand search account"',
          },
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr) auto',
            sm: 'minmax(0, 1fr) min(340px, calc(100vw - 368px)) minmax(0, 1fr)',
          },
          gap: 1,
          alignItems: 'start',
          pointerEvents: 'none',
          '& > *': { pointerEvents: 'auto' },
        }}
      >
        <Box
          sx={(theme) => ({
            gridArea: 'brand',
            justifySelf: 'start',
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            p: 0.5,
            px: 1.5,
            height: toolbarHeight,
            color: 'text.primary',
            filter:
              theme.palette.mode === 'dark'
                ? 'drop-shadow(0 1px 1px #171a17)'
                : 'drop-shadow(0 1px 1px #fff)',
            cursor: 'default',
            userSelect: 'none',
          })}
        >
          <HubOutlined
            color="primary"
            sx={{ fontSize: 16 }}
            aria-hidden="true"
          />
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            BKTraffic
          </Typography>
        </Box>
        <Stack
          spacing={0.75}
          sx={{ gridArea: 'search', width: 'min(340px, 100%)', mx: 'auto' }}
        >
          <PlaceSearch
            near={currentLocation?.position}
            onPlace={(target) => {
              cancel()
              setPlace(target)
              setLocationFocused(false)
              setPendingLocation(undefined)
              setSelectedNode(null)
              setNearbyPosition(undefined)
              setNoNearbyNode(false)
            }}
          />
          {basemap && !basemap.url && (
            <Alert severity="warning" sx={compactAlert}>
              {t(
                basemap.error
                  ? 'traffic_map.basemap_load_failed'
                  : 'traffic_map.basemap_unavailable',
              )}
            </Alert>
          )}
        </Stack>

        <MapTopRightMenu
          height={toolbarHeight}
          profile={profile}
          navigate={navigate}
          onLogout={onLogout}
          loggingOut={loggingOut}
        />
      </Box>

      <Box
        sx={{
          ...widget,
          left: '50%',
          transform: 'translateX(-50%)',
          bottom: 'max(24px, env(safe-area-inset-bottom))',
          width: '100%',
          pointerEvents: 'none',
        }}
      >
        {map && (
          <Stack
            spacing={1}
            sx={{
              ...widget,
              right: 16,
              bottom: { xs: 'calc(100% + 8px)', sm: 0 },
              pointerEvents: 'auto',
            }}
          >
            <MapZoomControls map={map} />
            <CurrentLocationControl
              active={locationFocused}
              loading={locating}
              error={locationError}
              onLocate={locateManually}
              onDismissError={cancel}
            />
          </Stack>
        )}
        <Snackbar
          open={noNearbyNode}
          autoHideDuration={4500}
          onClose={() => setNoNearbyNode(false)}
          message={t('traffic_map.no_nearby_node')}
        />
        <Stack
          spacing={0.5}
          sx={{
            width: 'min(340px, calc(100% - 32px))',
            mx: 'auto',
            pointerEvents: 'auto',
          }}
        >
          {logoutError && (
            <Alert severity="error" sx={compactAlert}>
              {logoutError}
            </Alert>
          )}
          {error && (
            <Alert severity="error" sx={compactAlert}>
              {t('traffic_map.error')}
            </Alert>
          )}
          {(loading || forecast) && (
            <Paper
              sx={[
                glassSurface,
                {
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  alignItems: 'center',
                  columnGap: 1,
                  py: 0.5,
                  px: 1,
                  borderRadius: 2,
                  textAlign: 'center',
                },
              ]}
            >
              <Typography
                component="span"
                role="status"
                variant="caption"
                color="text.secondary"
              >
                {loading
                  ? t(observed ? 'traffic_map.loading_real' : 'traffic_map.loading_pred')
                  : observed
                    ? t('traffic_map.observed_window', { minutes: observationMinutes })
                    : t('traffic_map.predicted_window', {
                        minutes: selection.minutes,
                        time: formatDate(forecast?.resolvedTimestamp),
                      })}
              </Typography>
              {forecast && routes.length === 0 && (
                <Typography
                  component="span"
                  variant="caption"
                  color="text.secondary"
                >
                  {t('traffic_map.empty')}
                </Typography>
              )}
              {legend && routes.length > 0 && (
                <Stack
                  direction="row"
                  useFlexGap
                  sx={{
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    columnGap: 1,
                  }}
                >
                  {legend.map(({ level, range }) => (
                    <Stack
                      key={level}
                      direction="row"
                      spacing={0.5}
                      sx={{ alignItems: 'center' }}
                    >
                      <Box
                        aria-hidden="true"
                        sx={{
                          width: 10,
                          height: level === 'jam' ? 5 : 3,
                          borderRadius: 1,
                          bgcolor: trafficColors[level],
                        }}
                      />
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        {t(`traffic_map.level.${level}`)} {range}
                      </Typography>
                    </Stack>
                  ))}
                  {routes.some(({ disputed }) => disputed) && (
                    <Typography variant="caption" color="text.secondary">
                      {t('traffic_map.disputed_legend')}
                    </Typography>
                  )}
                  {routes.some(({ stale }) => stale) && (
                    <Typography variant="caption" color="text.secondary">
                      {t(observed ? 'traffic_map.observed_fallback' : 'traffic_map.stale_legend', { minutes: observationMinutes })}
                    </Typography>
                  )}
                </Stack>
              )}
            </Paper>
          )}
          <Paper sx={[glassSurface, { py: 0.5, px: 2, borderRadius: 3, boxSizing: 'border-box', minWidth: 0 }]}>
            <MuiTooltip title={modelLabels[modelId]} arrow placement="top" describeChild>
              <TextField
                select
                fullWidth
                size="small"
                label={t('agents.wizard_model')}
                value={modelId}
                sx={{
                  mt: 1,
                  minWidth: 0,
                  maxWidth: '100%',
                  '& .MuiSelect-select': {
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  },
                }}
                onChange={(event) => {
                  const model = event.target.value
                  if (model !== 'lstm-v1' && model !== 'gcn-lstm-v2') return
                  setModelId(model)
                  setSelection({ minutes: 0, targetTimeMs: observedBucketStart(Date.now(), model) })
                }}
              >
                <MenuItem value="gcn-lstm-v2">{modelLabels['gcn-lstm-v2']}</MenuItem>
                <MenuItem value="lstm-v1">{modelLabels['lstm-v1']}</MenuItem>
              </TextField>
            </MuiTooltip>
            <TimeHorizonSlider
              modelId={modelId}
              value={selection.minutes}
              onChange={(minutes) =>
                setSelection({
                  minutes,
                  targetTimeMs: forecastTargetTime(Date.now(), minutes, modelId),
                })
              }
            />
          </Paper>
        </Stack>
      </Box>
    </Box>
  )
}

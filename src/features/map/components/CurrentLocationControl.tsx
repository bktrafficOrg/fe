import MyLocationIcon from '@mui/icons-material/MyLocation'
import { Alert, CircularProgress, IconButton, Snackbar, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { LocationError } from '../hooks/currentLocation'

export function CurrentLocationControl({
  active,
  loading,
  disabled,
  error,
  onLocate,
  onDismissError,
}: {
  active: boolean
  loading: boolean
  disabled?: boolean
  error?: LocationError
  onLocate: () => void
  onDismissError: () => void
}) {
  const { t } = useTranslation()
  const label = t('traffic_map.my_location')
  return (
    <>
      <Tooltip title={label} placement="left">
        <span style={{ display: 'inline-flex' }}>
          <IconButton
            aria-label={label}
            aria-busy={loading}
            color={active ? 'primary' : 'default'}
            disabled={disabled || loading}
            onClick={onLocate}
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: 'background.paper',
              boxShadow: 2,
              '&:hover': { bgcolor: 'background.paper' },
            }}
          >
            {loading ? <CircularProgress size={18} /> : <MyLocationIcon fontSize="small" />}
          </IconButton>
        </span>
      </Tooltip>
      <Snackbar open={Boolean(error)} onClose={onDismissError} autoHideDuration={6500}>
        <Alert severity="warning" onClose={onDismissError}>
          {error && t(`traffic_map.location_${error}`)}
        </Alert>
      </Snackbar>
    </>
  )
}

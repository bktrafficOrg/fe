import { useEffect, useRef, useState } from 'react'
import { CurrentLocationError, resolveCurrentLocation, type Location, type LocationError } from './currentLocation'

export function useCurrentLocation() {
  const request = useRef<AbortController | null>(null)
  const lastLocation = useRef<Location | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<LocationError>()

  useEffect(() => () => request.current?.abort(), [])

  function cancel() {
    request.current?.abort()
    request.current = null
    setBusy(false)
    setError(undefined)
  }

  function locate(onPosition: (location: Location) => void) {
    if (request.current) return
    setError(undefined)
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    void resolveCurrentLocation({
      cached: lastLocation.current,
      signal: controller.signal,
      onPosition: (location) => {
        lastLocation.current = location
        onPosition({ ...location, position: [...location.position] })
      },
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setError(error instanceof CurrentLocationError ? error.code : 'unavailable')
    }).finally(() => {
      if (request.current !== controller) return
      request.current = null
      setBusy(false)
    })
  }

  return { locate, cancel, busy, error }
}

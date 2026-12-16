import type { PlacePosition } from './useGeocode'

const storageKey = 'bktraffic:map:current-location'
const ttl = 3 * 60_000

export interface Location {
  position: PlacePosition
  accuracy?: number
  label: string
  expiresAt: number
}

export type LocationError = 'permission_denied' | 'unavailable' | 'timeout' | 'unsupported'

function readLocation(): Location | undefined {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
    if (!stored || typeof stored !== 'object') return
    const { position, accuracy, label, expiresAt } = stored as Partial<Location>
    if (
      Array.isArray(position) && position.length === 2 &&
      typeof position[0] === 'number' && Math.abs(position[0]) <= 90 &&
      typeof position[1] === 'number' && Math.abs(position[1]) <= 180 &&
      typeof label === 'string' && typeof expiresAt === 'number' && expiresAt > Date.now()
    ) return {
      position, label, expiresAt,
      ...(typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy >= 0 ? { accuracy } : {}),
    }
  } catch {
    // Location still works when browser storage is unavailable.
  }
}

function saveLocation(location: Location) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(location))
  } catch {
    // In-memory location remains available for this component.
  }
}

export class CurrentLocationError extends Error {
  readonly code: LocationError

  constructor(code: LocationError) {
    super(code)
    this.code = code
  }
}

export async function resolveCurrentLocation({
  cached,
  useCache = true,
  signal,
  reverse,
  onPosition,
}: {
  cached?: Location
  useCache?: boolean
  signal: AbortSignal
  reverse?: (position: PlacePosition, signal: AbortSignal) => Promise<string | null>
  onPosition: (location: Location) => void
}): Promise<Location> {
  if (useCache) {
    const location = cached && cached.expiresAt > Date.now() ? cached : readLocation()
    if (location) {
      onPosition(location)
      return location
    }
  }
  if (!navigator.geolocation) throw new CurrentLocationError('unsupported')

  // Browser GPS callbacks cannot be cancelled, but ignored results must not modify the UI.
  const { position, accuracy } = await new Promise<Pick<Location, 'position' | 'accuracy'>>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({
        position: [coords.latitude, coords.longitude],
        ...(Number.isFinite(coords.accuracy) && coords.accuracy >= 0 ? { accuracy: coords.accuracy } : {}),
      }),
      ({ code }) => reject(new CurrentLocationError(
        code === 1 ? 'permission_denied' : code === 3 ? 'timeout' : 'unavailable',
      )),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    )
  })
  signal.throwIfAborted()

  const label = position.map((value) => value.toFixed(5)).join(', ')
  const current = { position, ...(accuracy === undefined ? {} : { accuracy }), label, expiresAt: Date.now() + ttl }
  saveLocation(current)
  onPosition(current)

  if (!reverse) return current

  const address = await reverse(position, signal).catch(() => null)
  signal.throwIfAborted()
  if (!address?.trim()) return current

  const resolved = { ...current, label: address.trim() }
  saveLocation(resolved)
  return resolved
}

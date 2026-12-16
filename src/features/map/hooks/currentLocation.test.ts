import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveCurrentLocation } from './currentLocation'

const storageKey = 'bktraffic:map:current-location'
const now = 1_000_000

describe('resolveCurrentLocation', () => {
  const stored = new Map<string, string>()
  const getCurrentPosition = vi.fn()
  const reverse = vi.fn<(position: [number, number], signal: AbortSignal) => Promise<string | null>>()
  const onPosition = vi.fn()

  function locate() {
    return resolveCurrentLocation({ signal: new AbortController().signal, reverse, onPosition })
  }

  beforeEach(() => {
    stored.clear()
    vi.resetAllMocks()
    vi.spyOn(Date, 'now').mockReturnValue(now)
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    })
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
    getCurrentPosition.mockImplementation((success: PositionCallback) => {
      success({ coords: { latitude: 10.123456, longitude: 106.123456, accuracy: 85 } } as GeolocationPosition)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('uses fresh coordinates immediately, then resolves and caches the address', async () => {
    reverse.mockResolvedValue('District 1')
    const location = await locate()
    expect(getCurrentPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), {
      enableHighAccuracy: true,
      timeout: 10_000,
      maximumAge: 60_000,
    })
    expect(onPosition).toHaveBeenCalledWith({
      position: [10.123456, 106.123456],
      accuracy: 85,
      label: '10.12346, 106.12346',
      expiresAt: now + 180_000,
    })
    expect(location.label).toBe('District 1')
    expect(JSON.parse(stored.get(storageKey) ?? 'null')).toEqual(location)
  })

  it('reuses sessionStorage without GPS or a reverse lookup', async () => {
    const cached = { position: [10, 106], label: 'District 1', expiresAt: now + 1000 }
    stored.set(storageKey, JSON.stringify(cached))
    await expect(locate()).resolves.toEqual(cached)
    expect(onPosition).toHaveBeenCalledWith(cached)
    expect(getCurrentPosition).not.toHaveBeenCalled()
    expect(reverse).not.toHaveBeenCalled()
  })

  it('requests browser geolocation for map initialization even with cached coordinates', async () => {
    const cached = { position: [10, 106] as [number, number], label: 'District 1', expiresAt: now + 1000 }
    stored.set(storageKey, JSON.stringify(cached))
    const location = await resolveCurrentLocation({
      cached,
      useCache: false,
      signal: new AbortController().signal,
      onPosition,
    })
    expect(getCurrentPosition).toHaveBeenCalledOnce()
    expect(location.position).toEqual([10.123456, 106.123456])
  })

  it('reports unsupported geolocation before publishing a position', async () => {
    vi.stubGlobal('navigator', {})
    await expect(locate()).rejects.toMatchObject({ code: 'unsupported' })
    expect(onPosition).not.toHaveBeenCalled()
  })

  it('caches and reuses GPS accuracy when used without reverse lookup', async () => {
    const signal = new AbortController().signal
    const first = await resolveCurrentLocation({ signal, onPosition })
    expect(first.accuracy).toBe(85)
    await expect(resolveCurrentLocation({ signal, onPosition })).resolves.toEqual(first)
    expect(getCurrentPosition).toHaveBeenCalledOnce()
  })

  it('keeps formatted coordinates when reverse geocoding fails', async () => {
    reverse.mockRejectedValue(new Error('offline'))
    await expect(locate()).resolves.toMatchObject({ label: '10.12346, 106.12346' })
    expect(onPosition).toHaveBeenCalledOnce()
  })

  it.each([[1, 'permission_denied'], [2, 'unavailable'], [3, 'timeout']])(
    'maps browser error %i to %s',
    async (code, label) => {
      getCurrentPosition.mockImplementation((_, failure: PositionErrorCallback) => {
        failure({ code } as GeolocationPositionError)
      })
      await expect(locate()).rejects.toMatchObject({ code: label })
      expect(reverse).not.toHaveBeenCalled()
      expect(onPosition).not.toHaveBeenCalled()
    },
  )
})

import { useEffect, useRef, useState } from 'react'
import { publicApi } from '../../../services/http'

export type PlacePosition = [lat: number, lng: number]

type SearchStatus = 'idle' | 'loading' | 'missing' | 'failed'

export function useGeocode() {
  const request = useRef<AbortController | null>(null)
  const [status, setStatus] = useState<SearchStatus>('idle')

  useEffect(() => () => request.current?.abort(), [])

  function reset() {
    request.current?.abort()
    request.current = null
    setStatus('idle')
  }

  async function search(query: string): Promise<PlacePosition | undefined> {
    const q = query.trim()
    if (!q) return

    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setStatus('loading')

    try {
      const { position } = await publicApi<{
        position: { lat: number; lng: number } | null
      }>('/map/search', {
        params: { q },
        signal: controller.signal,
      })
      if (controller.signal.aborted) return

      if (!position) {
        setStatus('missing')
        return
      }
      setStatus('idle')
      return [position.lat, position.lng]
    } catch {
      if (!controller.signal.aborted) setStatus('failed')
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  return { status, search, reset }
}

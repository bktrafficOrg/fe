import { useEffect, useState } from 'react'
import { publicApi } from '../../services/http'

const voyagerTiles =
  'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
export const positronTiles =
  'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
export const voyagerAttribution =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attribution/">CARTO</a>'
export const initialCenter: [number, number] = [10.7769, 106.7009]

export function useBasemap(tileTemplate = voyagerTiles) {
  const [config, setConfig] = useState<{ url?: string; error?: boolean }>()

  useEffect(() => {
    const request = new AbortController()
    void publicApi<{ cartoBasemapKey: string | null }>('/map/config', {
      signal: request.signal,
    }).then(
      ({ cartoBasemapKey }) => {
        if (!request.signal.aborted) {
          setConfig({
            url: cartoBasemapKey
              ? tileTemplate + '?key=' + encodeURIComponent(cartoBasemapKey)
              : undefined,
          })
        }
      },
      () => {
        if (!request.signal.aborted) setConfig({ error: true })
      },
    )
    return () => request.abort()
  }, [tileTemplate])

  return config
}

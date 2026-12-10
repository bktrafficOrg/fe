import { useEffect, useState } from 'react'
import { publicApi } from '../../../services/http'
import type { PlacePosition } from './useGeocode'

export interface PlaceSuggestion {
  id: string
  label: string
  subLabel: string
}

const cache = new Map<string, { options: PlaceSuggestion[]; expiresAt: number }>()
const pending = new Map<string, Promise<PlaceSuggestion[]>>()
const ttl = 5 * 60_000
const historyKey = 'bktraffic:map:recent-searches'

export function readRecentPlaces(): PlaceSuggestion[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]')
    if (!Array.isArray(value)) return []
    return value
      .filter(
        (item): item is PlaceSuggestion =>
          item &&
          typeof item.id === 'string' &&
          typeof item.label === 'string' &&
          typeof item.subLabel === 'string',
      )
      .slice(0, 5)
  } catch {
    return []
  }
}

export function rememberPlace(option: PlaceSuggestion, previous: PlaceSuggestion[]) {
  const recent = [option, ...previous.filter(({ id }) => id !== option.id)].slice(0, 5)
  try {
    localStorage.setItem(historyKey, JSON.stringify(recent))
  } catch {
    // Keep the in-memory history if local storage is disabled.
  }
  return recent
}

export function getSuggestionPosition(id: string): PlacePosition | undefined {
  const prefix = id.split(':', 1)[0]
  const parts = prefix.split(',')
  if (parts.length !== 2 || parts.some((part) => !part.trim())) return
  const [lat, lng] = parts.map(Number)
  if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return [lat, lng]
}

function fetchSuggestions(key: string, q: string, lat?: number, lng?: number) {
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.options)
  const existing = pending.get(key)
  if (existing) return existing

  const request = publicApi<PlaceSuggestion[]>('/api/locations/suggest', { params: { q, lat, lng } })
    .then((options) => {
      const now = Date.now()
      for (const [query, entry] of cache) {
        if (entry.expiresAt <= now) cache.delete(query)
      }
      if (cache.size >= 100) {
        const oldest = cache.keys().next()
        if (!oldest.done) cache.delete(oldest.value)
      }
      cache.set(key, { options, expiresAt: now + ttl })
      return options
    })
    .finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}

export function usePlaceSuggestions(query: string, near?: PlacePosition) {
  const q = query.trim().toLowerCase()
  const lat = near ? Number(near[0].toFixed(3)) : undefined
  const lng = near ? Number(near[1].toFixed(3)) : undefined
  const key = q ? JSON.stringify([q, lat, lng]) : ''
  const [result, setResult] = useState<{ key: string; options: PlaceSuggestion[] }>()

  useEffect(() => {
    if (!key) return
    let active = true
    const cached = cache.get(key)
    const delay = cached && cached.expiresAt > Date.now() ? 0 : 300
    const timer = window.setTimeout(() => {
      void fetchSuggestions(key, q, lat, lng).then(
        (options) => {
          if (active) setResult({ key, options })
        },
        () => {
          if (active) setResult({ key, options: [] })
        },
      )
    }, delay)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [key, q, lat, lng])

  return {
    options: key && result?.key === key ? result.options : [],
    loading: Boolean(key && result?.key !== key),
  }
}

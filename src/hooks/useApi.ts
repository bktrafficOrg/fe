import { useCallback, useEffect, useRef, useState } from 'react'
import { api, cursor } from '../services/http'
import type { Page } from '../services/http'
import { message } from '../utils/forms'

export function useResource<T>(path: string | null, refreshMs?: number) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{
    path: string
    version: number
    data?: T
    error: string
  }>()
  useEffect(() => {
    if (!path) return
    const endpoint = path
    let current = true
    let pending = false
    function load() {
      if (pending || !current) return
      pending = true
      void api<T>(endpoint)
        .then(
          (data) => {
            if (current) setState({ path: endpoint, version, data, error: '' })
          },
          (error) => {
            if (current)
              setState((previous) => ({
                path: endpoint,
                version,
                error: message(error),
                data: previous?.path === path ? previous.data : undefined,
              }))
          },
        )
        .finally(() => {
          pending = false
        })
    }
    load()
    const timer =
      refreshMs === undefined
        ? undefined
        : window.setInterval(() => {
            if (!document.hidden) load()
          }, refreshMs)
    return () => {
      current = false
      window.clearInterval(timer)
    }
  }, [path, version, refreshMs])
  const previous = state?.path === path ? state : undefined
  return {
    data: previous?.data,
    loading: Boolean(path) && previous?.version !== version,
    error: previous?.version === version ? previous.error : '',
    reload: () => setVersion((current) => current + 1),
    replace: (data: T) => {
      if (path) setState({ path, version, data, error: '' })
    },
  }
}

export function useList<T>(
  path: string,
  key: string,
  direction = 'after',
  refreshMs?: number,
) {
  const [items, setItems] = useState<T[]>([])
  const [next, setNext] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const version = useRef(0)

  const load = useCallback(
    async (after?: string | null) => {
      const request = ++version.current
      setLoading(true)
      setError('')
      try {
        const page = await api<Page & Record<string, T[]>>(
          cursor(path, after, direction),
        )
        if (request !== version.current) return
        setItems((previous) =>
          after ? [...previous, ...page[key]] : page[key],
        )
        setNext(page.nextCursor)
      } catch (error) {
        if (request === version.current) setError(message(error))
      } finally {
        if (request === version.current) setLoading(false)
      }
    },
    [path, key, direction],
  )

  useEffect(() => {
    let active = true
    queueMicrotask(() => {
      if (active) void load()
    })
    return () => {
      active = false
      version.current += 1
    }
  }, [load])

  useEffect(() => {
    if (refreshMs === undefined || loading) return
    let active = true
    let running = false
    const timer = window.setInterval(async () => {
      if (document.hidden || running) return
      const request = version.current
      running = true
      try {
        const fresh: T[] = []
        let after: string | null = null
        do {
          const page: Page & Record<string, T[]> = await api(
            cursor(path, after, direction),
          )
          if (!active || request !== version.current) return
          fresh.push(...page[key])
          after = page.nextCursor
        } while (after && fresh.length < items.length)
        setItems(fresh)
        setNext(after)
        setError('')
      } catch (error) {
        if (active && request === version.current) setError(message(error))
      } finally {
        running = false
      }
    }, refreshMs)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [refreshMs, loading, path, key, direction, items.length])

  return { items, next, loading, error, reload: load, more: () => load(next) }
}

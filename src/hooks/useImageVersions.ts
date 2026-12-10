import { useEffect, useState } from 'react'
import { apiResponse } from '../services/http'

export type ImageComponent = 'agent' | 'server'

interface ImageVersion {
  tag: string
  label: string
  isLatest: boolean
  publishedAt: string | null
}

interface ImageVersions {
  repository: string
  versions: ImageVersion[]
}

export function useImageVersions(component: ImageComponent) {
  const [refreshCount, setRefreshCount] = useState(0)
  const [result, setResult] = useState<{
    component: ImageComponent
    refreshCount: number
    data?: ImageVersions
    failed?: boolean
  }>()

  useEffect(() => {
    const abort = new AbortController()
    const request = { component, refreshCount }
    void apiResponse<ImageVersion[]>(`/api/versions/${component}`, {
      signal: abort.signal,
      params: refreshCount ? { refresh: true } : undefined,
    })
      .then(({ data, headers }) => {
        if (abort.signal.aborted) return
        const repository: unknown = headers['x-image-repository']
        if (typeof repository !== 'string' || !Array.isArray(data) || !data.length)
          throw new Error('Missing image repository or versions')
        setResult({ ...request, data: { repository, versions: data } })
      })
      .catch(() => {
        if (abort.signal.aborted) return
        setResult((previous) => ({
          ...request,
          data: previous?.component === component ? previous.data : undefined,
          failed: true,
        }))
      })
    return () => abort.abort()
  }, [component, refreshCount])

  const current = result?.component === component ? result : undefined
  const loading = current?.refreshCount !== refreshCount
  return {
    data: current?.data,
    loading,
    failed: !loading && current?.failed,
    refresh: () => setRefreshCount((count) => count + 1),
  }
}

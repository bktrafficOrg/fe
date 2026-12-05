import { useEffect, useState } from 'react'
import { providers } from '../services/session'

export function useGoogleAvailability() {
  const [availability, setAvailability] = useState<
    'checking' | 'available' | 'disabled' | 'unreachable'
  >('checking')
  useEffect(() => {
    let active = true
    void providers().then(
      (result) => {
        if (active) setAvailability(result.google ? 'available' : 'disabled')
      },
      () => {
        if (active) setAvailability('unreachable')
      },
    )
    return () => {
      active = false
    }
  }, [])
  return availability
}

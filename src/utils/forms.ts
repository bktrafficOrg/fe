import i18n from '../locales/i18n'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'

export function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : i18n.t('forms.the_action_failed_please_try_again')
}

export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const running = useRef(false)

  async function run<T>(action: () => Promise<T>, confirmation?: string) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const result = await action()
      if (confirmation) setSuccess(confirmation)
      return result
    } catch (error) {
      setError(message(error))
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return { busy, error, success, run }
}

export function submitForm(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  return new FormData(event.currentTarget)
}

export function field(data: FormData, name: string) {
  return String(data.get(name) ?? '')
}

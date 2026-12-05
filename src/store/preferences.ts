import { createContext, useContext } from 'react'

export type ColorMode = 'light' | 'dark'
export const Preferences = createContext<{
  mode: ColorMode
  toggleMode: () => void
}>({ mode: 'light', toggleMode: () => undefined })
export const usePreferences = () => useContext(Preferences)

export function savedPreference(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Session still works without storage. */
  }
}

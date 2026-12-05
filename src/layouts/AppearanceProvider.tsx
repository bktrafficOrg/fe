import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createTheme, CssBaseline, ThemeProvider } from '@mui/material'
import {
  Preferences,
  savedPreference,
  savePreference,
} from '../store/preferences'
import type { ColorMode } from '../store/preferences'

const fontFamily = '"Roboto", system-ui, "Segoe UI", Arial, sans-serif'

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ColorMode>(() => {
    const saved = savedPreference('bktraffic:theme')
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = mode
    document.documentElement.style.colorScheme = mode
    savePreference('bktraffic:theme', mode)
  }, [mode])
  const theme = useMemo(
    () =>
      createTheme({
        palette:
          mode === 'dark'
            ? {
                mode,
                primary: { main: '#ffaf87', contrastText: '#231611' },
                background: { default: '#191b18', paper: '#272a24' },
                error: { main: '#ffaba3' },
              }
            : {
                mode,
                primary: { main: '#a23e1b', contrastText: '#fff' },
                error: { main: '#a62928' },
                text: { primary: '#24251f', secondary: '#625e54' },
              },
        shape: { borderRadius: 9 },
        typography: {
          fontFamily,
          button: { textTransform: 'none', fontWeight: 700 },
        },
        components: {
          MuiButton: { defaultProps: { disableElevation: true } },
          MuiCssBaseline: {
            styleOverrides: { ':root': { fontFamily } },
          },
        },
      }),
    [mode],
  )
  return (
    <Preferences.Provider
      value={{
        mode,
        toggleMode: () =>
          setMode((current) => (current === 'light' ? 'dark' : 'light')),
      }}
    >
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </Preferences.Provider>
  )
}

import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import type { ProxyOptions } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'BKTRAFFIC_')
  const target = env.BKTRAFFIC_API_TARGET || 'http://127.0.0.1:3000'
  const proxy: Record<string, ProxyOptions> = {
    ...Object.fromEntries(
      [
        '/users',
        '/api/versions',
        '/agents',
        '/topology',
        '/nodes',
        '/billing/quota',
        '/billing/orders',
        '/billing/webhook',
        '/admin/stats',
        '/admin/fl-servers',
        '/map/config',
        '/map/search',
        '/map/now',
        '/map/forecast',
        '/api/map/suggest',
        '/api/locations',
        '^/auth/(?:providers|google(?:/callback)?|refresh|logout|password/[^/?]+)(?:[?]|$)',
      ].map((path) => [path, { target }]),
    ),
    '^/auth/(?:login|register)(?:[?]|$)': {
      target,
      bypass: (request) =>
        request.method === 'POST' ? undefined : '/index.html',
    },
  }
  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-runtime',
                test: /node_modules[/](react|react-dom|scheduler)[/]/,
              },
            ],
          },
        },
      },
    },
  }
})

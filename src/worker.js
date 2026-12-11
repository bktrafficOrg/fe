const backendOrigin = 'https://api.bktraffic.online'

const apiPrefixes = [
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
]

const authRoutes =
  /^\/auth\/(?:providers|google(?:\/callback)?|refresh|logout|password\/[^/]+)$/

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url)
    const isAuthFormPost =
      request.method === 'POST' &&
      (pathname === '/auth/login' || pathname === '/auth/register')
    const isApiRoute = apiPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(prefix + '/'),
    )

    if (!isAuthFormPost && !authRoutes.test(pathname) && !isApiRoute) {
      return env.ASSETS.fetch(request)
    }

    const upstream = new URL(backendOrigin)
    upstream.pathname = pathname
    upstream.search = search
    return fetch(new Request(upstream, request), { redirect: 'manual' })
  },
}

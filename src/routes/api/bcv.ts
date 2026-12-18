import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/bcv')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { fetchBcvRates } = await import('@/server/bcv')
          const rates = await fetchBcvRates()
          return Response.json({ success: true, ...rates }, {
            headers: {
              'Cache-Control': 'public, max-age=0, must-revalidate',
              'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=300, stale-while-revalidate=600',
            },
          })
        } catch (error) {
          return Response.json({ success: false, error: error instanceof Error ? error.message : 'BCV no disponible' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
        }
      },
    },
  },
})

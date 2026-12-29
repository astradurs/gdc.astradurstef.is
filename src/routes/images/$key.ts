import { createFileRoute } from '@tanstack/react-router'
import { env } from 'cloudflare:workers'

export const Route = createFileRoute('/images/$key')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const image = await env.IMAGES.get(params.key)
        if (!image) return new Response('Not found', { status: 404 })
        return new Response(image.body, {
          headers: {
            'Content-Type': 'image/jpeg',
            'X-Content-Type-Options': 'nosniff',
            // Keys are never reused: a new image gets a new key.
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        })
      },
    },
  },
})

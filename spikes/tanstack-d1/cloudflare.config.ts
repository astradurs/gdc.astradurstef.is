import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'gdc-spike-tanstack',
    compatibilityDate: '2026-12-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@tanstack/react-start/server-entry',
    observability: { enabled: true },
    env: {
      DB: bindings.d1({
        // Local placeholder. Replace with the id from `cf d1 create`.
        id: '00000000-0000-4000-8000-000000000016',
        name: 'gdc-spike',
      }),
      IMAGES: bindings.r2({ name: 'gdc-spike-images' }),
      BETTER_AUTH_SECRET: bindings.secret(),
      BETTER_AUTH_URL: bindings.secret(),
      // Only used by the one-off imports in src/lib/import.ts.
      WORKOS_API_KEY: bindings.secret(),
      SANITY_PROJECT_ID: bindings.secret(),
      SANITY_DATASET: bindings.secret(),
    },
  },
})

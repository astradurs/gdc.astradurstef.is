import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { redwood } from "rwsdk/vite";
import { defineConfig } from "vite";

export default defineConfig({
  // Tailwind and RSC both need the client/ssr environments declared up front.
  environments: { ssr: {} },
  server: { port: 3000, strictPort: true },
  plugins: [
    cloudflare({ viteEnvironment: { name: "worker" } }),
    redwood(),
    tailwindcss(),
  ],
});

// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { nitro } from "nitro/vite";

const isVercelBuild = process.env.VERCEL === "1";

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// @cloudflare/vite-plugin builds from this — wrangler.jsonc main alone is insufficient.
export default defineConfig({
  // Lovable's default production adapter targets Cloudflare. Vercel needs
  // Nitro instead; selecting by environment keeps both deployment paths valid.
  cloudflare: isVercelBuild ? false : undefined,
  plugins: isVercelBuild ? nitro({ preset: "vercel" }) : [],
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    build: {
      // Stable vendor chunks improve repeat-visit caching and keep game code
      // separate from the large Three.js runtime.
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules/three") || id.includes("node_modules/@react-three")) {
              return "three-vendor";
            }
            if (id.includes("node_modules/@supabase")) return "supabase-vendor";
          },
        },
      },
    },
  },
});

// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Where the Django API lives. The deployed site proxies /api/v1/* and /media/* there, so the
// browser only ever talks to the frontend's own origin (no CORS, no mixed content).
// Override at build time with API_PROXY_TARGET=https://your-api-host
const API_TARGET = (process.env.API_PROXY_TARGET || "https://kampnexa.duckdns.org").replace(
  /\/+$/,
  "",
);

type NitroOptions = NonNullable<Parameters<typeof defineConfig>[0]>["nitro"];

// The wrapper forwards the whole object to nitro, but its types only list a few keys.
const nitro = {
  // Applied by every nitro target (Vercel routes, Cloudflare, Node), unlike vercel.json.
  routeRules: {
    "/api/v1/**": { proxy: `${API_TARGET}/api/v1/**` },
    "/media/**": { proxy: `${API_TARGET}/media/**` },
  },
} as NitroOptions;

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  nitro,
});

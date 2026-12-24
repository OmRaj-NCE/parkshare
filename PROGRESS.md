# ParkShare Progress

## Part 1–28 — DONE

## Part 29 — PWA — DONE
- Created src/app/manifest.ts (Next.js generates /manifest.webmanifest):
  name, short_name, description, start_url, display: standalone,
  theme_color #2f7bf6, background_color #ffffff, lang en-IN,
  two SVG icons (any + maskable)
- Created public/icons/icon.svg and public/icons/icon-maskable.svg
- Created src/app/offline/page.tsx (friendly offline fallback)
- Created public/sw.js:
  - caches /offline and / on install
  - skips non-GET, cross-origin, /api/, and /_next/ requests
  - navigation requests network-first, offline fallback on failure
- Created src/components/pwa/ServiceWorkerRegister.tsx:
  registers /sw.js after page load, production only
- Updated src/app/layout.tsx:
  - metadata.icons (icon + apple)
  - metadata.appleWebApp (capable, statusBarStyle, title)
  - viewport.themeColor #2f7bf6
  - mounted ServiceWorkerRegister in body
- Tested in production (npm run build && npm start):
  - DevTools → Application → Manifest shows the manifest
  - DevTools → Application → Service Workers shows /sw.js activated
  - Offline toggle → navigation shows /offline page
  - Install app → opens in standalone window
  - Dev mode does not register SW (no stale-cache issues)
- Smoke tests still pass 13/13
- Committed and pushed

## Part 30 — Next
- Deployment to free-tier hosting (Vercel)
- Production environment variables
- Production Supabase redirect URLs
- Custom production build verification
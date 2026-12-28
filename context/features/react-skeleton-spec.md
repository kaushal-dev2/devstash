# React skeleton

Roadmap step 3.

## Why

Every frontend feature needs a running React app with the project's styling, routing, data fetching and one shared API client that talks to Django safely. This step builds that base and proves it end to end: the home page shows whether the Django API is up.

## Spec sections to read

- `project-overview.md`: Architecture (development proxy), Tech Stack (frontend rows), Frontend (Routes and Rules), UI/UX Guidelines (first list only), Project Structure (`frontend/`)

## Requirements

- `frontend/` is created with Vite's `react-ts` template, using npm. React 19, TypeScript in strict mode.
- **Tailwind CSS v4** through the `@tailwindcss/vite` plugin:
  - The theme lives in `src/index.css` under `@theme`.
  - No `tailwind.config.js`.
- **shadcn/ui** set up with its CLI:
  - `components.json`, the `cn()` helper in `src/lib/utils.ts`, and the `@/` import alias in TypeScript and Vite.
  - Only the `button` component for now.
- **Dark mode by default:** the `dark` class on `<html>`.
- **React Router** in data mode (`createBrowserRouter`):
  - `/`: a placeholder home page showing the API status.
  - `/dashboard`: a placeholder page.
  - Any other path: a "Page not found" page with a link home.
- **TanStack Query:** one `QueryClient` provided in `main.tsx`, and query keys from one `queryKeys` object in `src/api/queryKeys.ts`.
- **API client** in `src/api/client.ts`, the only file that calls `fetch`:
  - Sends cookies (`credentials: "include"`) and JSON.
  - Reads the `csrftoken` cookie and sends it as `X-CSRFToken` on POST, PUT, PATCH and DELETE.
  - Turns error responses into a typed `ApiError` carrying `status`, `code` (when the API sends one) and `fieldErrors`.
  - Exposes `apiGet`, `apiPost`, `apiPatch` and `apiDelete`.
- **Health check on the home page:**
  - A `useHealth` hook in `src/hooks/useHealth.ts` calls `/api/health/`.
  - The page shows "API: ok", "API: database unreachable" or "API: can't reach the server".
  - The response type is defined in `src/types/health.ts`.
- **Vite dev proxy:** `/api`, `/_allauth`, `/admin` and `/static` go to Django on `http://127.0.0.1:8000`, so the browser sees one origin (`localhost:5173`).
- **Tests:** Vitest, React Testing Library and jsdom. `npm run test` runs them once.
- **Lint:** ESLint from the Vite template. `npm run lint` passes.
- **Build:** `npm run build` type-checks, then builds.

## Out of scope

- The dashboard layout and any DevStash UI (steps 5 and 6).
- Sign-in, the session hook and `RequireAuth` (step 12).
- Getting Django to set the `csrftoken` cookie. That comes with allauth in step 12; here the client is tested with a simulated cookie.
- Toasts (sonner), icons (lucide-react), Monaco and markdown packages. Each is added by the step that first uses it.
- Building React into Django's static files for Vercel (steps 10 and 11).

## Acceptance criteria

- [ ] With Django running, `npm run dev` serves http://localhost:5173 and the home page shows "API: ok".
- [ ] With Django stopped, the home page shows "API: can't reach the server", with no crash.
- [ ] http://localhost:5173/dashboard shows its placeholder, and an unknown path shows "Page not found".
- [ ] http://localhost:5173/admin/ shows the Django admin through the proxy.
- [ ] The page is dark by default, and the shadcn `Button` renders with the theme.
- [ ] No `tailwind.config.js` or `tailwind.config.ts` exists.
- [ ] `npm run test` passes, with tests that the client:
  - sends `X-CSRFToken` on POST and not on GET
  - sends cookies
  - turns a 400 into an `ApiError` with field errors
  - reads `code` from a 403 or 503 body
- [ ] `npm run test` also checks that the home page shows each of the three API states.
- [ ] `npm run lint` and `npm run build` pass, and the build has no TypeScript errors.

## Slices

1. **Vite, Tailwind and shadcn:**
   - scaffold `frontend/`, Tailwind v4, the `@/` alias
   - shadcn init and the `button` component, dark mode
   - a temporary page with a Button
   - lint and build pass
2. **Router, data and API client:**
   - React Router routes and pages
   - `QueryClientProvider` and `queryKeys`
   - `src/api/client.ts`, the `useHealth` hook, the health status on the home page
   - the Vite proxy
3. **Tests:**
   - Vitest, React Testing Library and jsdom setup
   - the client tests and the home page tests listed above

## Depends on

- 1 (done). The proxy check needs Django from step 2, which is also done.

## References

- `context/screenshots/dashboard-ui-main.png`: for the colour feel only; the layout is step 5.
- Vite, Tailwind v4, shadcn/ui, React Router and TanStack Query docs.

## Open questions

- **Template versions.** On 2026-12-28 the latest releases were Vite 8.4, React 19.3, React Router 8.5, TanStack Query 5.109, Tailwind 4.3, Vitest 5.1 and TypeScript 7.1. Use whatever the Vite template and the shadcn CLI install. If they pin an older TypeScript, keep it: don't upgrade TypeScript by hand in this step.

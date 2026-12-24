# CLAUDE.md - velvet (Alter Tracker Frontend)

Staff portal for Club Vanta's Alter meetups. See `README.md` for the stack and setup, and `../alter-tracker-backend/CLAUDE.md` for the API side.

---

## RULE: senior-PR quality bar

Every change has to be set up correctly, done efficiently, and modularized, and it has to pass a PR review from a senior engineer. "It works" is not enough.

What that means in practice:

1. **Follow the existing patterns.** Read the surrounding code first and match its structure, naming, and idioms. Put code where the "Code map" below says, and API types are generated (`npm run generate:api`), never written by hand.
2. **Keep it modular.** Small components and hooks with one job each. No copy-paste: extract what is shared. No dead code, debug logs, or leftover TODOs.
3. **Keep it efficient.** No unnecessary renders, requests, or recomputations on large lists (the guest list has 1000+ entries). Measure before and after when performance is the point of the change.
4. **Test it.** New logic gets tests, and bug fixes get a test that fails without the fix.
5. **Verify before calling it done.** Everything CI runs has to pass locally:

   ```bash
   npm run check     # typecheck + prettier + eslint
   npm run test:run  # Vitest
   npm run test:ct   # Cypress component tests
   npm run test:e2e  # Cypress E2E (starts the dev server in e2e mode)
   npm run build
   ```

6. **Review non-trivial changes before the PR.** For anything beyond a small, mechanical change, run a review agent (for example `/code-review`) over the diff. It checks correctness, code quality, and architecture. Fix the real findings, push back on the wrong ones with a reason, and only then open the PR.

---

## Code map

```
src/
  main.tsx                 entry: React Query client, router, <App />
  app/                     composition root: route table (App.tsx), Shell layout
  features/<feature>/      one folder per area of the app (auth, dashboard, meetups,
                           guests, staff, organizations, events, stats)
    index.ts               the feature's public API: pages + what other features use
    <Name>Page.tsx         route components, at the feature root
    components/            the feature's components (one component per file)
    api/                   TanStack Query hooks for the feature's endpoints
    hooks/                 UI state hooks (filters, URL state)
    lib/                   pure logic, unit tested with Vitest
    tabs/<tab>/            stats only: one folder per tab
  domain/<entity>/         logic several features share, with an index.ts:
                           session (useAuth, useOrg), guest, meetup
  components/              shared UI used by several features; ui/ is shadcn
  hooks/                   generic React hooks with no domain knowledge
  lib/                     generic utilities; i18n/ holds the translations
  api/                     openapi-fetch client, generated types, query keys
  tests/factories/         typed API payload factories (Vitest and Cypress)
cypress/                   E2E specs, support commands; see cypress/README.md
```

Rules (ESLint enforces the first two with `no-restricted-imports`, and the file size with `max-lines`):

- **Layers only import to the right:** `app → features → components → domain → hooks / lib / api`. A feature never imports another feature's internals.
- **Cross a boundary through `index.ts`:** `import { GuestProfile } from "@/features/guests"`, never `@/features/guests/components/GuestProfile`. Inside a feature, use relative imports. `features/stats/index.ts` exports only the page, because App lazy-loads it to keep recharts out of the main bundle.
- **Where does new code go?** Used by one feature: inside it. Used by two or more features: `domain/<entity>/` if it is domain logic or data, `components/` if it is UI. Generic (no domain words): `lib/` or `hooks/`.
- **Keep files small.** A component file over ~300 lines has more than one job: split it into `components/`. ESLint (`max-lines`) fails a `.tsx` file over 300 lines of code, except tests and the generated `components/ui/`. Pages compose components and own the page's state; they do not render long inline JSX for dialogs, rows or sections.
- **Testing:** see `cypress/README.md`. Cypress component tests (`*.cy.tsx`, next to the component) for components, Cypress E2E (`cypress/e2e/<feature>/`) for user flows, Vitest (`*.test.ts`) for pure logic and hooks.

---

## Lessons from past reviews

Each item below was a real finding in an earlier PR. Check for them before asking for review.

### Data and cache

- **Invalidate everything a mutation touches.** Use the helpers in `src/api/queryKeys.ts` (`invalidateMeetupGuests`, `invalidateGuestIdentity`, `invalidateAllGuestIdentities`), never inline query keys. A Mazmo sync once left guest names stale in other meetups' cached lists because only one key was invalidated.
- **Loading and error are not "no".** When UI depends on a query (for example ban status), gate it on the query succeeding. Treating `undefined` as "not banned" showed wrong actions while loading and caused backend 409s.
- **Hide actions the backend refuses.** If the API rejects an action for a state (ban or unlink a banned guest, edits on a finalized meetup), the UI must not offer it, or must disable it with a reachable explanation.
- **Fix the contract at the source.** Types come from `npm run generate:api`. If a field is always present but typed optional, fix the backend schema instead of adding `!` or fallbacks here.

### Components and routing

- **Reuse shared components** from `src/components/` (`GuestBadges`, `GuestAvatar`, `FactStrip`, `ListToolbar`) instead of reimplementing them.
- **Param routes reuse the component instance.** Navigating `/meetups/a` to `/meetups/b` keeps local state (open sheets, search). Key the page by the route param or reset that state, and add a test for it.
- **Phones first.** Check layouts at 375px. Cypress specs for door flows also run at a 375px viewport. jsdom has no `matchMedia`, so in Vitest `useMediaQuery` needs a stub or the mobile branch is never tested.

### Text, i18n, and accessibility

- Every user-facing string goes in `src/lib/i18n/messages/<area>.ts` in both English and Spanish (`es` is typed against `en`, so a missing translation fails the typecheck). Keys are global: a key lives in exactly one module. Check that the Spanish copy means the same thing, not just that it exists.
- Split names into characters with `Array.from()`, not indexing, so emoji names do not break into lone surrogates.
- Search goes through `src/lib/searchText.ts` and sorting through `src/lib/sortNames.ts` (Spanish collation, so `Ñ` sorts after `N`). Do not write new normalization.
- Keep a correct heading hierarchy (h1, h2, h3), use `focus-visible` rings, and keep small text at 4.5:1 contrast or more.
- Do not explain a disabled control with `title` alone; keyboard and screen-reader users cannot reach it. Use `aria-describedby`. Do not put `aria-label` on elements that do not support it, such as a bare `<dl>`.

### Stats drill-down

- **A chart whose groups open in detail uses `DrillCard`** (`features/stats/components/segment/`) with the group's `StatsSegmentKind`. It adds the group buttons (the keyboard and phone way in) and the detail panel under the card. Bars can toggle a group too, but never as the only way. A tab that has a `DrillCard` provides `StatsScopeContext` with its `orgId` and `query`.
- **Faces come from `components/faces/`** (`Face`, `useFaceCard`) with a card body per list. Visit bands and their colours live in `lib/visitBands.ts`. Do not copy a face wall into a new component.
- **A per-event chart in the all-events view opens the event on a bar click** with `openEventBar` and `OpenEventHint`. The tab gets `onShowEvent` from `StatsTabProps`.

### Performance

- The React Compiler is on, so do not add `useMemo` or `useCallback` by default. Values that cross hook boundaries can still need a manual memo. Only keep one after measuring (4x CPU throttle on `/guests` with 1000+ guests) and add a comment saying why it is there.

### Tests

- Assert exact values, not substrings of glued `textContent`. Brittle matches broke on harmless markup changes.
- Mock every endpoint a new component calls, and cover the loading, error, and empty states, not just the happy path.
- Test fixtures must satisfy the full generated type. Do not cast partial objects. Use the factories in `src/tests/factories`.
- Cypress specs follow `cypress/README.md`: `data-cy` selectors or `cy.getByRole`, `cy.stubApi` for every request, `cy.loginAs` instead of the login form, aliases instead of `cy.wait(ms)`.

## Traps and practices

### CI

- The "Cypress smoke (real backend)" job checks out the backend branch with the same name as the Velvet branch, and falls back to backend `main`. A change that spans both repos needs the backend branch pushed under the Velvet branch's name. Otherwise smoke runs against `main` and can pass for the wrong reason.
- `npm run generate:api` reads the backend's `main` from GitHub. For a change that spans both repos, generate against the backend branch first: `OPENAPI_SOURCE=../alter-tracker-backend/openapi.json npm run generate:api`.
- `npm run test:smoke` locally needs the same env as the CI job: `E2E_PASSWORD` (15+ characters, CI uses `ci-smoke-password-not-a-secret`) for `scripts/seed_e2e.py`, and a backend on `:8000` already migrated. Point that backend and the seed at a scratch database (`DATABASE_URL`), not the dev one: the seed resets the smoke organization.

### Manual testing against a local backend

- The backend's CORS allows only ports 5173, 5200 and 4173 on localhost: a dev server on any other port gets every API call blocked. Use `vite --mode smoke --port 5200` (stop it before running Cypress, which needs 5200).
- To see the sign-up requests with real data: seed with `scripts/seed_e2e.py`, create a token in the org page, and POST to `/integrations/registrations` with it. A request is accepted only for the org's next open alter (date in the future, not finalized), and the seeded meetups are today's, so move one forward in the scratch database first.
- Reusing a seeded scratch database without knowing its `E2E_PASSWORD`: don't re-seed (that resets the org). Set a known password on `e2e-owner` and `e2e-door` with `app.core.security.get_password_hash` and an `UPDATE users`, then log in at `/auth/token`.

- `direnv exec` in the backend checkout loads its devenv, whose `DATABASE_URL` (the dev database) replaces one exported before the call. Export the scratch `DATABASE_URL` inside the command (`direnv exec . bash -c 'export DATABASE_URL=...; uv run ...'`), or migrations and `seed_e2e.py` run against the dev database. Check with `select name from organizations` before trusting the run.

### Cypress

- `AddMemberDialog.cy.tsx` "selects a result with the keyboard" fails on a cold first run, on `main` too: rerun it alone before treating it as a regression.
- On the NixOS hosts Cypress exits 1 with no message unless it runs with the X11 and library workaround of the global `shell-hygiene` rule; pass `VELVET_BROWSER=chromium` to the npm scripts.
- Run one Cypress suite at a time. `test:ct` and `test:e2e` both serve on port 5200, and two runs at once make unrelated specs fail at random (unstubbed requests to `organizations//...`, missing elements). Wait for one run to finish before starting the next, even in the background.
- The app and `cy.mount` use a data router (`createBrowserRouter`, `createMemoryRouter`) so a page can call `useBlocker`. A test helper that renders with `<MemoryRouter>` cannot mount a component that blocks navigation (the roles section).
- A request still pending when a test ends is caught by the next test's `cy.intercept` on the same route, so that test's `cy.wait("@alias")` reads the stale request. A test that stubs a `delay` and ends while the request is in flight must `cy.wait` for it before it ends.
- Phone and Instagram render only with `guests:contact` (`useCan`). A component test that mounts without `as`, or `as: "staff"`, sees "Hidden" (`RestrictedValue`) instead of the value: mount with `as: "orgAdmin"` to assert contact data, and keep a staff case for the hidden text. A role that is not a system role comes from `makeUserWithPermissions` (`cy.loginAs(role, { user })` in E2E).
- A new request on a page breaks the E2E specs that stub that page piece by piece (loading and error cases skip the `stub<Page>Detail` helper). Add the stub to the page helper, then grep the specs that visit the page for the hand-built cases.
- Hiding something from a role, or adding to a list the UI offers (audit log types, sort keys), breaks E2E specs of other pages that log in as that role or assert the whole list (`directory-sort`, `audit-log-filter`). Grep `cypress/e2e` for the label before pushing; the specs run only for the files touched miss them.
- A card with two hidden values (phone and Telegram) renders two `restricted-value` elements, so `cy.getBySel("restricted-value").should("have.text", ...)` fails on the glued text. Scope it: `cy.getBySel("request-phone").findBySel("restricted-value")`. Its text includes the screen-reader reason: `"Hidden: Your role cannot see contact details"`.
- The API token queries (`useApiTokens`, `useApiTokenCatalog`) retry a failed fetch once (`retryUnlessForbidden`), even though the test query client sets `retry: false`: a stubbed 500 is requested twice, a second later. A spec that re-stubs after an error waits for both (`cy.get("@alias.all").should("have.length", n)`), or the retry hits the new stub.
- `cy.mount` has no `<Toaster />`: a component spec that asserts a toast mounts one next to the component and calls `toast.dismiss()` first (see `MergeGuestsRoute.cy.tsx`).
- A `SelectTrigger`'s text includes its chevron, so `have.text` on the combobox fails. Give the `SelectValue` a `data-cy` (`<name>-value`) and assert on that.
- In headless Electron a short CSS transition (the focus ring after `Esc` closes a menu) can stall short of its end for seconds. `checkA11yAA` finishes finite animations instead of waiting for them; don't bring back a wait that asserts none are running.
- `cy.mount(..., { as })` and `cy.loginAs` answer `GET /push/config` with push off through `stubSessionRequests`, so the alerts banner and bell stay out of other specs. A spec about them passes `pushConfig` to `cy.mount`: a `cy.stubApi` placed after the mount loses the race with the request, and one placed before is overridden by the default.
- `src/features/notifications/` reaches the browser only through `pushBrowser` (`lib/pushBrowser.ts`), so specs stub it with `stubBrowser` (`cypress/support/push.ts`). `Notification.requestPermission` must stay the first `await` of `enable()`: Safari refuses the prompt otherwise.
- A user-dependent value read in a `useState` initializer sees `user === null` on the first render: the opt-in banner hid itself for good that way. Read it per render, or wait for the user.
- `public/sw.js` is plain JavaScript outside ESLint and TypeScript, and `sw.test.ts` runs its source inside `new Function("self", code)`: use `self.clients`, `self.registration` and `self.location` in it, never bare globals. A `// @vitest-environment node` test needs the guard in `src/tests/setup.ts`, which touches `Element`.

# Organization settings as pages - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `/organizations/:orgId` into a Discord-style menu (Members, Roles, API tokens) with one screen per section, a screen per role, and a screen per token edited in place with a save bar, replacing the 4-step token wizard.

**Architecture:** `OrganizationDetailPage` keeps its `key={orgId}` and renders nested `<Routes>` under `/organizations/:orgId/*`. Each section becomes a route component at the feature root (`Org*Page.tsx`). Roles reuse `useRoleDraft` and `RoleDetail`; tokens get a `useTokenDraft` hook that holds what `ApiTokenDialog` computes today, and a single-form `OrgTokenPage`.

**Tech Stack:** React 19, React Router (data router, `useBlocker`), TanStack Query, shadcn/ui, Tailwind, Vitest, Cypress (component + E2E).

**Spec:** `docs/superpowers/specs/2026-12-24-org-settings-pages-design.md` (read it first; every task argues from it).

## Global Constraints

- Follow `CLAUDE.md` (senior-PR bar, code map, layers, `max-lines` 300 per `.tsx`).
- Every new string in `src/lib/i18n/messages/organizations.ts`, `roles.ts` or `apiTokens.ts`, in English and Spanish (voseo). Keys used nowhere after the change are deleted in both languages.
- No backend change. No `GET` for one token: a token screen reads it from `useApiTokens(orgId)`.
- Phones first: check every screen at 375px. Door-style E2E specs for these flows run at 375px.
- Back arrows go to a fixed parent path, never `navigate(-1)`.
- Only one draft (role or token) is mounted at a time (React Router allows one active blocker).
- No em dashes in code, comments, copy or commits.
- Before calling it done: `npm run check`, `npm run test:run`, `npm run test:ct`, `npm run test:e2e`, `npm run build`, then a `/code-review` over the branch.

## Review Focus

1. A deep link to a role or token id that does not exist (or was deleted in another tab) shows the "not found" line with a link back, not a blank screen or a crash. Test in Task 2 and Task 5.
2. Switching org with the URL (`/organizations/a/roles/x` to `/organizations/b/roles/x`) resets everything and shows "not found" for the foreign role. Test in Task 2.
3. Leaving a dirty token screen through the back arrow or the menu asks first; discarding and coming back shows the saved token. Test in Task 5.
4. Disabling or rolling a token while its form has unsaved changes keeps those changes in the form after the list refetch. Test in Task 6.
5. At 375px the floating save bar does not cover the last control of the token screen (the Delete button). Test in Task 6 (E2E at 375px scrolls to Delete and clicks it).

## Shared mechanisms (every task follows these)

- **Leaving on purpose.** `useRoleDraft` and `useTokenDraft` expose `leave(to: string, opts?: { replace?: boolean })`: it sets a `leavingRef.current = true` that the `useBlocker` predicate checks first, then calls `navigate`. Every programmatic navigation after a success (role created or deleted, token created and secret closed, token deleted) goes through `leave`, because `discard()` + `navigate()` in the same handler is still blocked (the predicate sees the last render's `dirty`). Only the blocker's own Discard uses `draft.discard()` then `blocker.proceed()`.
- **Links are absolute.** Every link inside the org screens is built from `orgId`: `/organizations/${orgId}/roles/${id}`. A relative `to={id}` resolves wrong from `/roles/:roleId`.
- **Load before "not found".** A role or token screen shows a skeleton while its list (and, for tokens, the catalog) loads, an error with retry when a query fails, and `OrgItemNotFound` only after the list succeeded without the id.
- **Who sees what.** Members and roles sub-routes without the permission render `OrgItemNotFound` with an access text. Token sub-routes without `api_tokens:manage`, or after a 403 (`ApiTokensForbiddenError`), render the existing `apiTokensForbidden` line (`data-cy="api-tokens-forbidden"`), as the spec says.
- **Headers.** `OrgHeader` (name, slug, edit org, arrow to `/organizations`) renders only on the menu, unchanged. Every sub-screen renders `SubPageHeader` instead: one h1 and one back arrow per screen.
- **Each task leaves the app building and every test green.** A task that changes what a route renders updates the E2E specs that visit it in the same task.

---

### Task 1: Menu, nested routes, members screen

**Files:**

- Modify: `src/app/App.tsx` (route path `/organizations/:orgId/*`, same `members:manage` gate)
- Modify: `src/features/organizations/OrganizationDetailPage.tsx` (header + child `<Routes>`; index route renders the menu)
- Create: `src/features/organizations/components/OrgSettingsMenu.tsx`
- Create: `src/features/organizations/components/SubPageHeader.tsx`
- Create: `src/features/organizations/components/OrgItemNotFound.tsx`
- Create: `src/features/organizations/OrgMembersPage.tsx`
- Test: `src/features/organizations/components/OrgSettingsMenu.cy.tsx`, update `cypress/e2e/organizations/organization-detail.cy.ts`, `organization-members.cy.ts`, `add-member.cy.ts`, `organizations-list.cy.ts` (it waits for `@getMembers` after opening an org), `organization-roles.cy.ts` and `api-tokens.cy.ts` (visit `/roles` and `/tokens`)

**Interfaces:**

- Produces:
  - `OrgSettingsMenu({ orgId, show }: { orgId: string; show: { members: boolean; roles: boolean; tokens: boolean } })`: a `<nav>` with a list of `<Link>` rows to `members`, `roles`, `tokens`, chevron at the right, `data-cy="org-menu-<members|roles|tokens>"`.
  - `SubPageHeader({ title, backTo, backLabel, action }: { title: string; backTo: string; backLabel: string; action?: ReactNode })`: back arrow link (`aria-label={backLabel}`), `<h1>` title, optional action at the right.
  - `OrgItemNotFound({ text, backTo, backLabel }: { text: string; backTo: string; backLabel: string })`: `data-cy="org-item-not-found"`.
  - Child route table (relative): `""` menu, `members`, `roles`, `roles/:roleId`, `tokens`, `tokens/new`, `tokens/:tokenId`, `*` navigates to the menu. Until Task 2, `roles` and `roles/:roleId` render the current `RolesSection` under a `SubPageHeader`; until Task 4, `tokens` renders the current `ApiTokensSection` (with its dialogs) and `tokens/new`, `tokens/:tokenId` redirect to `tokens`.
  - Gates (spec "The menu"): `members` = `can.has("members:manage")`, `roles` = `can.has("roles:manage")`, `tokens` = `can.has("api_tokens:manage")`, with `can = useOrgPermissions(orgId)`. A sub-route the viewer lacks renders `OrgItemNotFound` with an "access" text.

- [ ] **Step 1:** Write `OrgSettingsMenu.cy.tsx`: renders three rows when all `show` flags are true, with hrefs `/organizations/org-1/members`, `.../roles`, `.../tokens`; renders only the Members row when `show = { members: true, roles: false, tokens: false }`.
- [ ] **Step 2:** Run `npx cypress run --component --spec src/features/organizations/components/OrgSettingsMenu.cy.tsx`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement the three components, `OrgMembersPage` (`SubPageHeader` + `MembersSection`), the nested routes, and the `OrgHeader` props.
- [ ] **Step 4:** Run the component test. Expected: PASS.
- [ ] **Step 5:** Update the E2E specs listed in Files: `organization-detail.cy.ts` asserts the menu rows (and no Roles/Tokens rows for a viewer without those permissions); members specs visit `/organizations/${VANTA.id}/members`; `organizations-list.cy.ts` waits only for what the menu loads; roles and tokens specs visit their sub-route. Add `it("goes back from members to the menu")`. Run `npm run test:e2e -- --spec "cypress/e2e/organizations/*"`. Expected: PASS.
- [ ] **Step 6:** `npm run check`, then commit `feat(org): settings menu with a screen per section`.

### Task 2: Role list and role screens

**Files:**

- Create: `src/features/organizations/OrgRolesPage.tsx` (`/roles`: `SubPageHeader` with "Nuevo rol" action, `RoleList` as links, loading/error/empty)
- Create: `src/features/organizations/OrgRolePage.tsx` (`/roles/:roleId`: list at the left on `md`, `RoleDetail`, `UnsavedChangesBar`, dialogs; rendered with `key={roleId}`)
- Modify: `src/features/organizations/OrganizationDetailPage.tsx` (wire both role routes)
- Modify: `components/RoleList.tsx` (rows become absolute `<Link>`s, prop `orgId`, `selectedId?: string` for `aria-current="page"`; drop `onSelect`)
- Modify: `components/RoleDetail.tsx`, `components/PermissionGroup.tsx` (Admin: only the `roleAdminHasAll` line, no groups; remove `PermissionGroup`'s now-dead `isAdmin` prop)
- Modify: `hooks/useRoleDraft.ts` (add `leave`, see Shared mechanisms)
- Delete: `components/RolesSection.tsx`, `components/RolePicker.tsx` (and `RolesSection.cy.tsx`, moving its cases to the new pages' tests)
- Test: `src/features/organizations/OrgRolePage.cy.tsx`, `OrgRolesPage.cy.tsx`, `src/features/organizations/OrganizationDetailPage.cy.tsx`, update `cypress/e2e/organizations/organization-roles.cy.ts`. Every case of `RolesSection.cy.tsx` (switch toggles, dependency notes, reserved permissions, save, discard, create, delete, errors) moves to the new page tests; none is dropped.

**Interfaces:**

- Consumes: `SubPageHeader`, `OrgItemNotFound` (Task 1); `useOrgRoles`, `useUpdateOrgRolePermissions`, `useRoleDraft`, `CreateRoleDialog`, `DeleteRoleDialog`, `DiscardChangesDialog`, `UnsavedChangesBar` as they are.
- Produces: `UnsavedChangesBar` gains `label?: string` (default `t("roleUnsaved")`), `cy?: string` (replaced in review by `cyPrefix?: string`, default `"role"`), and `blockedReason?: { id: string; text: string }` (when set: Save disabled, the text shown in the bar, Save has `aria-describedby={id}`). Task 5 uses these.

- [ ] **Step 1:** Write `OrgRolePage.cy.tsx` tests:
  - `it("shows only the all-permissions line for Admin")`: no `role-permission-switch` exists, `roleAdminHasAll` text visible.
  - `it("does not bring back discarded changes")`: on role Caja toggle a switch, navigate to Staff, choose Discard, navigate back to Caja: the switch shows the saved value and no `role-unsaved-bar`.
  - `it("shows not found for an unknown role id")`: `org-item-not-found` visible, link to `/organizations/org-1/roles`.
  - `it("shows a skeleton, not 'not found', while roles load")` and `it("retries after a load error")`, on both pages; `OrgRolesPage` also has the empty and no-access cases.
  - `it("navigates to the new role after creating it")` and `it("goes back to the list after deleting a role with unsaved changes")` (no discard dialog appears: `leave` bypasses the blocker).
  - In `OrganizationDetailPage.cy.tsx`: `it("shows not found after switching org inside the app")`: mount at `/organizations/org-1/roles/role-caja`, then navigate the same router to `/organizations/org-2/roles/role-caja`, where org-2's role list (stubbed with ids that differ from org-1's, and the viewer has `roles:manage` in org-2) lacks it: `org-item-not-found` visible.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Discard from the blocker calls `draft.discard()` then `blocker.proceed()`. Creating a role calls `draft.leave` to its screen. Deleting calls `draft.leave` to the list. Keep the sr-only `role="status"` line of `RolesSection.tsx:130-132`.
- [ ] **Step 4:** Run the component tests. Expected: PASS.
- [ ] **Step 5:** Update `organization-roles.cy.ts` to the new routes, at 375px: open Roles from the menu, open a role, toggle, try the back arrow (discard dialog), save. Run the org E2E specs. Expected: PASS.
- [ ] **Step 6:** `npm run check`, commit `feat(org): a screen per role`.

### Task 3: Token form logic

**Files:**

- Modify: `src/features/organizations/lib/tokenForm.ts`
- Create: `src/features/organizations/hooks/useTokenDraft.ts`
- Test: `src/features/organizations/lib/tokenForm.test.ts`, `src/features/organizations/hooks/useTokenDraft.test.tsx`

**Interfaces:**

- Produces:
  - `applyTemplate(form: TokenForm, permissions: readonly ApiTokenPermission[], catalog: Catalog, opts: { name: string; expiresInDays?: number; now: Date }): TokenForm`: replaces `permissions` (normalized as `formFromTemplate` does) and `expires` (`NO_DATE` when no `expiresInDays`), sets `name` only when `form.name.trim() === ""`, keeps `ipIn`, `ipNotIn`, `notBefore`. `formFromTemplate` stays until Task 5 deletes it with `ApiTokenDialog`.
  - `templateWouldOverwrite(form: TokenForm): boolean`: true when `form.permissions.length > 0` or `form.expires.date !== ""`.
  - `useTokenDraft({ mode, token, catalog }: { mode: "new" | "edit"; token: ApiToken | undefined; catalog: Catalog | undefined })` returns `{ ready: boolean, form, patch(p: Partial<TokenForm>), pickTemplate(t: ApiTokenTemplate), template: TemplateText | null, dirty: boolean, problems: FormProblem[], saveBlocker: TranslationKey | null, warnings: TranslationKey[], createBody(): CreateBody, updateBody(): UpdateBody, saved(token: ApiToken): void, discard(): void, leave(to: string, opts?: { replace?: boolean }): void, blocker }`.
    - `mode` is known from the route before the list loads. In edit mode `ready` is false until `token` arrives; then `initial = formFromToken(token)` is taken once per token id (a refetch with the same id does not reset it). `saved(token)` replaces `initial` and `form` with `formFromToken(token)` after a successful PATCH, so the bar and the blocker go away. New mode: `form` starts at `EMPTY_TOKEN_FORM`.
    - `formProblems` and `tokenWarnings` get `initial` only in edit mode; in new mode they get `undefined` (passing EMPTY would hit the name-only shortcut at `tokenForm.ts:138-141` and hide `tokenNoPermissions`).
    - `dirty`: edit = `updateBody(initial, form)` non-empty; new = `updateBody(EMPTY_TOKEN_FORM, form)` non-empty.
    - `saveBlocker`: name required first, then the first entry of `problems` (the text keys `ApiTokenDialog.tsx:90-94` and `formProblems` use today), else `null`.
    - `warnings`: `tokenWarnings(form, catalog.permissions, initial)`.
    - `blocker`: `useBlocker` when `dirty` and the pathname changes, plus the `beforeunload` prompt, as `useRoleDraft` does.

- [ ] **Step 1:** Add Vitest cases to `tokenForm.test.ts`:
  - `applyTemplate keeps a typed name` (name "Mi caja" stays).
  - `applyTemplate fills an empty name` (equals the given name).
  - `applyTemplate keeps the IP filter` (`ipIn: ["1.2.3.4"]` stays).
  - `applyTemplate sets the expiry from expiresInDays` (30 days from a fixed `now`, `time: ""`).
  - `applyTemplate clears the expiry when the template has none`.
  - `templateWouldOverwrite` true with permissions, true with an expiry, false for `EMPTY_TOKEN_FORM` with a name.
- [ ] **Step 2:** Add `useTokenDraft.test.tsx`. `useBlocker` needs a data router and every existing Vitest test uses `<MemoryRouter>`: render a tiny harness component with `createMemoryRouter` + `<RouterProvider>`, the router created once per test outside any wrapper (a router created in the wrapper resets on every rerender). Cases:
  - new token: `dirty` false at start, true after `patch({ name: "x" })`, `saveBlocker` is the permissions problem key while no permission is set.
  - edit: rerender with a new token object with the same id and a different `last_used_at`: `form` keeps a patched name.
  - `discard()` returns to the initial form and `dirty` false.
  - `saved(newToken)` after a patched name: `dirty` false, `form.name` is the new token's name.
  - new token with only a name: `problems` contains the no-permissions problem (it would vanish if EMPTY were passed as `initial`).
  - `leave("/x")` while dirty navigates without a blocked state.
- [ ] **Step 3:** Run `npm run test:run -- src/features/organizations`. Expected: FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** Run again. Expected: PASS. Commit `feat(tokens): draft hook and template merge for the token screen`.

### Task 4: Token list screen

**Files:**

- Create: `src/features/organizations/OrgTokensPage.tsx` (`SubPageHeader` with "Nuevo token" linking to `tokens/new`, rows, loading/error with retry/empty/forbidden)
- Create: `src/features/organizations/components/ApiTokenListItem.tsx` (one `<Link>` row: name; status, then last use or expiry; `data-cy="api-token-row-<id>"`)
- Modify: `src/features/organizations/OrganizationDetailPage.tsx` (`tokens` renders `OrgTokensPage`; `tokens/new` and `tokens/:tokenId` still redirect to `tokens` until Task 5)
- Delete: `components/ApiTokensSection.tsx`, `components/ApiTokenRow.tsx` and their `.cy.tsx`. `TokenPermissionChips` stays until Task 5 (`TokenStartStep` imports it).
- Modify: `components/ApiTokenSecretDialog.cy.tsx` (it mounts `ApiTokensSection` at lines 8 and 37: mount the dialog on its own)
- Modify: `cypress/e2e/organizations/api-tokens.cy.ts` (only the list assertions; the create/edit flow is rewritten in Task 6, so mark those `it`s `it.skip` with a comment naming Task 6 until then)
- Test: `src/features/organizations/OrgTokensPage.cy.tsx`

**Interfaces:**

- Consumes: `useApiTokens`, `ApiTokensForbiddenError`, `SubPageHeader`.
- Produces: nothing new for later tasks.

- [ ] **Step 1:** Write `OrgTokensPage.cy.tsx`: a row per token linking to `/organizations/org-1/tokens/<id>`; a disabled token shows the disabled status; the empty state text; the error state with a retry that refetches; a 403 shows `api-tokens-forbidden`. Use factories from `src/tests/factories`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement and wire the `tokens` route.
- [ ] **Step 4:** Run. Expected: PASS. Run `npm run check` (nothing may import a deleted file). Commit `feat(tokens): token list as links`.

### Task 5: Token screen, create and edit

**Files:**

- Create: `src/features/organizations/OrgTokenPage.tsx` (both `tokens/new` and `tokens/:tokenId`; keyed by token id or `"new"`)
- Create: `src/features/organizations/components/TokenTemplateSelect.tsx` (shadcn `Select` of catalog templates by `TOKEN_TEMPLATE_TEXT` label; asks with the existing token discard `ConfirmDialog` copy when `templateWouldOverwrite(form)`)
- Create: `src/features/organizations/components/TokenWarnings.tsx` (the `tokenWarnings` list, as the summary renders it today)
- Rename: `components/TokenRestrictionsStep.tsx` to `components/TokenRestrictions.tsx` (always visible, problems next to fields as today)
- Modify: `api/useApiTokens.ts` (`useCreateApiToken` on success: drop `secret` from the response, append the rest to the cached list only if the list is cached, then invalidate. The secret never enters the query cache, decision 8 at `useApiTokens.ts:20-23`; a test asserts the cached item has no `secret` key.)
- Modify: `src/features/organizations/OrganizationDetailPage.tsx` (wire `tokens/new` and `tokens/:tokenId` to `OrgTokenPage`)
- Modify: `lib/tokenForm.ts` and its test (delete `formFromTemplate`)
- Delete: `components/ApiTokenDialog.tsx`, `components/TokenStartStep.tsx`, `components/TokenSummaryStep.tsx`, `components/TokenPermissionChips.tsx` and their tests
- Test: `src/features/organizations/OrgTokenPage.cy.tsx`

**Interfaces:**

- Consumes: `useTokenDraft`, `applyTemplate` (Task 3), `UnsavedChangesBar` props `label`, `cy`, `blockedReason` (Task 2), `SubPageHeader`, `OrgItemNotFound` (Task 1), `TokenPermissionGrid`, `ApiTokenSecretDialog`.
- Produces: `OrgTokenPage` leaves a slot after `TokenWarnings` for the actions of Task 6.

- [ ] **Step 1:** Write `OrgTokenPage.cy.tsx`:
  - `it("creates a token from a template")`: on `tokens/new` pick the website template: name filled, permissions set, Save posts the body `createBody` builds, the secret dialog shows, closing it lands on `tokens/<newId>` showing the token (no `org-item-not-found` in between).
  - `it("keeps a typed name when picking a template")`.
  - `it("asks before a template overwrites chosen permissions")`.
  - `it("disables Save with the reason while the name is empty")`: Save disabled, has `aria-describedby` pointing to the reason text.
  - `it("shows the expiry problem of a contact token")`: contact permission without expiry, `tokenContactExpiry` text next to the expiry field, Save disabled.
  - `it("shows the warnings")`: `contact:edit` (an edit level, which `tokenWarnEditNoIp` needs) and no IP: `tokenWarnContact`, `tokenWarnEditNoIp` visible.
  - `it("shows a skeleton while the token list or the catalog loads")` and `it("retries after the catalog fails")`.
  - `it("shows the forbidden line after a 403")`.
  - `it("hides the save bar after a successful edit")` (`saved` resets the draft).
  - `it("saves only what changed")`: edit the name of a token, PATCH body is `{ name }`.
  - `it("hides the save bar when the edit matches the token")`.
  - `it("shows not found for an unknown token id")`.
  - `it("asks before leaving with unsaved changes")`: back arrow opens the discard dialog; Discard leaves; coming back shows the saved token.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Order on screen: Name, template select (new only), permission grid, restrictions, warnings. Bottom padding leaves room for the fixed bar (`pb-24` as roles do). The bar uses `label={t("tokenUnsaved")}` (new key), `cyPrefix="token"` (bar `token-unsaved-bar`, buttons `token-save` and `token-discard`), and `blockedReason` from `saveBlocker`. Add an sr-only `role="status"` line like the roles page. After create, closing the secret dialog calls `draft.leave` to `/organizations/${orgId}/tokens/${id}` with `{ replace: true }`. After a PATCH success call `draft.saved(response)`.
- [ ] **Step 4:** Run. Expected: PASS. Commit `feat(tokens): edit a token in place on its own screen`.

### Task 6: Token actions on the token screen

**Files:**

- Create: `src/features/organizations/components/TokenActions.tsx` (Rotar, Desactivar/Activar, Borrar; `data-cy` `api-token-roll`, `api-token-toggle`, `api-token-delete`)
- Modify: `components/DeleteApiTokenDialog.tsx` (add `onDeleted: () => void`, called only on success; `onClose` stays for cancel)
- Modify: `OrgTokenPage.tsx` (render `TokenActions` for an existing token; delete navigates to `tokens`)
- Test: `components/TokenActions.cy.tsx`, `DeleteApiTokenDialog.cy.tsx`, rewrite `cypress/e2e/organizations/api-tokens.cy.ts` (remove every `it.skip` Task 4 left)

**Interfaces:**

- Consumes: `useUpdateApiToken` (toggle with `{ status: token.status === "disabled" ? "active" : "disabled" }`, as the deleted `ApiTokensSection.tsx:139-147` did), `RollApiTokenDialog`, `DeleteApiTokenDialog`, `draft.leave` (delete success leaves to the list even with unsaved changes).
- Produces: `TokenActions({ orgId, token, onDeleted }: { orgId: string; token: ApiToken; onDeleted: () => void })`.

- [ ] **Step 1:** Write the tests:
  - `DeleteApiTokenDialog.cy.tsx`: `it("calls onDeleted only after the delete succeeds")`, and cancel calls only `onClose`.
  - `OrgTokenPage.cy.tsx`: `it("keeps unsaved changes after disabling the token")`: type a new name, click Desactivar, after the list refetch the input still has the typed name and the status shows disabled.
  - `api-tokens.cy.ts` at 375px: from the menu, create, edit, roll, disable and delete a token, scrolling to Delete and clicking it with the save bar showing.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS. Commit `feat(tokens): roll, disable and delete from the token screen`.

### Task 7: Cleanup and full verification

**Files:**

- Modify: `src/lib/i18n/messages/apiTokens.ts`, `roles.ts`, `organizations.ts` (delete keys used nowhere: `tokenStep*`, `tokenStepOf`, summary keys, `tokenTplFromScratch*`, and others found by grep)
- Modify: `cypress/support/routes/organizations.ts` if stubs changed

- [ ] **Step 1:** For each key in the three message files, `grep -rn "\"<key>\"" src` outside `messages/`; delete the unused ones in `en` and `es`.
- [ ] **Step 2:** Run `npm run check && npm run test:run && npm run test:ct && npm run test:e2e && npm run build`. Expected: all pass.
- [ ] **Step 3:** Open the app against stubs or a local backend with Playwright at 375px and at 1280px: menu, a role, the token list, a new token, an existing token. One screenshot each, look at them, no console errors.
- [ ] **Step 4:** Commit `chore(i18n): drop the token wizard strings`. Run `/code-review` over the branch, fix real findings, then open the PR.

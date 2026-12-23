# Roles PR 5 (Velvet): roles settings, role picker for members, audit labels

Spec: `alter-tracker-backend/docs/superpowers/specs/2026-12-20-org-custom-roles-design.md`, sections 3, 6, 8, 9.2, 9.3, 10.2 and row 5 of 11.
Backend PR 1 to 3 are in production, and `src/api/types.ts` already matches the backend `openapi.json` (regenerated, no diff).

## Goal

An org admin (`roles:manage`) creates custom roles, turns their permissions on and off, saves them, deletes them, and assigns any role to a member.
The audit log names the six new event types.

## Decisions

- **Catalog metadata in one place.**
  `group`, `requires` and `reserved_for_admin` come only from the backend, in `GET /organizations/{org_id}/roles` (`permissions`).
  Velvet keeps only the human text: the `CATALOG` object in `src/domain/session/permissions.ts` changes its values from `true` to `{ label, description }` translation keys, still `satisfies Record<OrgPermission, ...>`.
  A new `PERMISSION_GROUP_LABEL` there is `satisfies Record<OrgPermissionGroup, TranslationKey>`.
  A permission or group added in the backend fails the typecheck until it gets its text.
  A Vitest test reads the `OrgPermission` union from `src/api/types.ts` (generated from the backend's openapi enum) and asserts `ORG_PERMISSIONS` has the same keys in the same order, since the comment claims "the backend's catalog order" and `satisfies` checks neither order nor that the generated file is the source.
  The UI renders permissions in the order the API sends them.
- **Dependencies are computed from the API's `requires`**, in a pure module `src/features/organizations/lib/rolePermissions.ts`:
  - `setPermission(current, key, on, catalog)` returns `{ next, changed }`.
    Turning one on also turns on its `requires`, transitively.
    Turning one off also turns off every permission that requires it, transitively.
    `changed` lists the keys switched automatically, for the small text.
  - `groupCatalog(catalog)`: groups in first-seen order, permissions in catalog order.
  - `inCatalogOrder(set, catalog)`: the full list sent in the PATCH.
  - `samePermissions(a, b)`: dirty check.
- **Leaving with changes asks first.**
  `useBlocker` needs a data router, and `src/main.tsx` uses `<BrowserRouter>`.
  `main.tsx` switches to `createBrowserRouter([{ path: "*", element: <App /> }])` with `<RouterProvider>`: `App` keeps its `<Routes>` as descendant routes, so nothing else changes.
  The Cypress component mount (`cypress/support/component.tsx`) switches from `<MemoryRouter>` to `createMemoryRouter` the same way, so components that call `useBlocker` mount.
  Vitest tests that render with `<MemoryRouter>` never render the roles section, so they stay.
  Three exits are covered: another role in the list or picker (in-section confirm), an in-app navigation (`useBlocker`), and reload or closing the tab (`beforeunload`).
  All three show or trigger the same confirm dialog except `beforeunload`, which only the browser can show.
- **Desktop and phone without two trees of state.**
  One `RolesSection` owns the query, the selected role and the draft.
  The list (`RoleList`, `hidden md:block`) and the picker (`RolePicker`, a `Select`, `md:hidden`) are two views of the same state, switched by CSS, so jsdom and `matchMedia` play no part.
- **The save bar** is `fixed`, not `sticky`: the window scrolls, not `main` (`Shell.tsx`). On phones it sits above the bottom nav; the section adds bottom padding while it shows.
- **Blocking** only fires when the pathname changes, so search or hash changes never prompt. Creating a role while dirty goes through the same confirm as picking another role.
- **Saving** sends `PATCH` with `{ permissions }`, the full list in catalog order.
  On success the returned role replaces the one in the cache (`setQueryData`, no flash of the old switches) and the list is invalidated.
  On 409 or 422 the `detail` goes to a toast (`extractApiError`) and the draft stays.
- **System roles**: Admin shows every switch on and disabled, with the note "El rol Admin siempre tiene todos los permisos" and no save bar.
  Staff and custom roles show reserved permissions off and disabled with "Solo para Admin".
  The delete button exists only when `deletable`; with members it is disabled and explained with `aria-describedby` ("Reasigna a sus N miembros primero").
  Editability comes from the API flags (`editable`, `deletable`), not from `system_key`.
- **No rename** in this PR: the spec's UI (9.2) has create and delete only.
- **Members**: `OrgRoleSelect` takes the roles from `GET roles` and works with `role_id`; `MemberRow` shows `role_name` (the backend's system role names are fixed, and the same in both languages); `AddMemberDialog` starts on the role whose `system_key` is `STAFF`.
  Member mutations (add, change, remove) send `{ role_id }` and invalidate the members, the roles (member counts) and the audit log.
  Role mutations invalidate the roles and the audit log; without rename they never change a member row.
  The member select shows the member's `role_name` until the roles load, and stays disabled until then.
  The last-admin 409 already reaches a toast through `extractApiError`; a test pins it.
- **Audit labels**: the six `ORG_ROLE_*` and `ORG_MEMBER_*` types get labels in `eventTypes.ts`, outside the filter list like the API token types.
- **Copy that says "admin"** and stops being true with custom roles: `mergeAdminOnly`, `mergeAskAdmin`, `requestAdminDecides`, `requestAlreadyDecided`, `weatherNoLocationStaff` say "your role" or "someone with permission" instead.
  `apiTokensForbidden` stays: `api_tokens:manage` is reserved to Admin.

## Files

New:

- `src/components/ui/switch.tsx`: shadcn base-ui switch (`@base-ui/react/switch`).
- `src/features/organizations/api/useOrgRoles.ts`: `useOrgRoles`, `useCreateOrgRole`, `useUpdateOrgRole`, `useDeleteOrgRole`.
- `src/features/organizations/lib/rolePermissions.ts` (+ `.test.ts`).
- `src/features/organizations/hooks/useRoleDraft.ts`: draft, dirty flag, blocker, `beforeunload`.
- `src/features/organizations/components/`: `RolesSection`, `RoleList`, `RolePicker`, `RoleDetail`, `PermissionGroup`, `UnsavedChangesBar`, `CreateRoleDialog`, `DeleteRoleDialog`, `DiscardChangesDialog`, each with a `.cy.tsx` where it has behaviour.
- `cypress/e2e/organizations/organization-roles.cy.ts`.

Changed:

- `src/main.tsx`, `cypress/support/component.tsx` (data router).
- `src/api/queryKeys.ts`: `orgRolesKey`, `invalidateOrgRoles`.
- `src/domain/session/permissions.ts` (+ test), `index.ts` exports.
- `OrganizationDetailPage.tsx`: `RolesSection` with `roles:manage` of the URL's org.
- `OrgRoleSelect`, `MemberRow`, `MembersSection`, `AddMemberDialog`, `useOrgMutations` and their specs.
- `src/features/events/lib/eventTypes.ts` (+ test), `messages/events.ts`.
- new `messages/roles.ts` (roles text), `guests.ts`, `registrations.ts`, `stats.ts` (copy).
- `cypress/support/routes/organizations.ts`: `stubOrgRoles`, added to `stubOrganizationDetail`; a roles factory in `src/tests/factories/admin.ts`.
- E2E specs that assert the old member select values (`organization-members`, `add-member`) and the changed copy (grep `cypress/e2e` and `src` specs).

## Tests (TDD)

1. Vitest: `rolePermissions` (on pulls requires, off drops dependents, transitive, reserved untouched, order), `roleLabel`, the catalog order test, event labels for the six types in both languages.
2. Cypress component, `RolesSection` at desktop and 375px:
   Admin all on and disabled with its note; reserved off and disabled with "Admin only" on Staff; turning on `registrations:review` turns on `guests:contact` with the small text; turning off `guests:contact` turns off the two that need it; the bar appears, Discard restores, Save sends the full list and shows the toast; 422 detail in a toast keeps the draft; another role while dirty asks first; create dialog posts the name and selects the new role; delete disabled with members and its reason reachable; delete without members confirms and deletes; loading, error and retry; `checkA11yAA`.
3. Cypress component: `OrgRoleSelect` lists the roles and sends `role_id`, `MemberRow` shows a custom role name, `AddMemberDialog` defaults to Staff and posts `role_id`.
4. E2E `organization-roles.cy.ts`: an org admin creates a role, toggles, saves, assigns it to a member; leaving with changes asks; demoting the last admin shows the 409 detail (as a site admin, who is not a member: an org admin's own row is locked).
   Update `organization-members` and `add-member` for `role_id`.

## Checks

`npm run check`, `npm run test:run`, `npm run test:ct`, `npm run test:e2e`, `npm run build`, `npm run test:smoke` against a local backend on a scratch Postgres (port 5434, container `roles-pr5-pg`).
Browser check with Playwright against that backend, desktop and 375px.

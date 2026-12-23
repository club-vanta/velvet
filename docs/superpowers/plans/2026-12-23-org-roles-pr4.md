# Roles PR 4 (Velvet): permission-based gates

Spec: `alter-tracker-backend/docs/superpowers/specs/2026-12-20-org-custom-roles-design.md`, sections 2.4, 3, 9.1, 9.4, 9.5, 10.2 and row 4 of 11.
Backend PR 1 to 3 are deployed: `GET /auth/userinfo` sends `role_id`, `role_name`, `role_system_key` and `permissions` on each `org_memberships[]` entry.

Goal: every gate reads a permission instead of "is org admin".
With only the system roles (production today) every user sees the same routes, menu items and buttons as before.
Out of scope (PR 5): the roles settings section, the role selector in members, audit labels.

## 1. Types

- `OPENAPI_SOURCE=../alter-tracker-backend/openapi.json npm run generate:api` (the backend `main` file is the same one).
- Factories (`src/tests/factories/session.ts`): `makeMembership` fills `role_id`, `role_name`, `role_system_key` and `permissions` from its `role` (ADMIN: whole catalog; STAFF: the three defaults), so `USERS.staff` and `USERS.orgAdmin` match what the backend sends.
  New `makeUserWithPermissions(permissions)` builds a member of `ORG_ID` with a custom role (`role: "STAFF"`, `role_system_key: null`, the given list), for tests of roles that are not system roles.
  `makeOrgMember` (`admin.ts`) gets the new member fields.

## 2. Session (`src/domain/session/`)

- `permissions.ts` (pure, Vitest):
  - `ORG_PERMISSIONS`: the runtime list, from an object checked with `satisfies Record<OrgPermission, true>` (a new backend permission breaks the typecheck).
  - `STAFF_DEFAULT_PERMISSIONS`: `door:checkin`, `guests:edit`, `meetups:import`.
  - `membershipPermissions(membership)`: `membership.permissions` when present; without it (a backend older than PR 3) the legacy `role`: ADMIN is the whole catalog, anything else the STAFF defaults.
    The parameter type has `permissions?` so the fallback needs no cast.
  - `orgPermissions(user, orgId)`: a site admin gets the whole catalog; a member gets `membershipPermissions` of that org; anyone else, or no user, gets an empty set.
- `OrgContext.tsx`: `useOrgPermissions(orgId?)` (active org without `orgId`) and `useCan(permission, orgId?)`.
  `useIsOrgAdmin` is deleted.
  `ActiveOrg.role` is deleted too: nothing reads it once `useIsOrgAdmin` is gone.
- `AuthContext.tsx`: `refreshUser()`.
  - Called when the tab becomes visible (`visibilitychange`) and when an org route answers 403.
  - Coalesced: calls while one is in flight share its promise.
    A 403-triggered refresh is skipped if the last refresh ended less than 30 seconds ago.
    The logic lives in a small pure helper (`src/lib/coalescedRefresh.ts`) with injected clock, unit tested: several 403 together make one `userinfo`, another 403 within 30 s makes none.
  - Never touches `isLoading` (that would unmount the app).
  - A 403 on the refresh's own `userinfo` (account disabled or unapproved after login) signs out like a 401.
    A 401 is already handled by the client middleware.
  - Skips `setUser` when the answer equals the current user, so a tab focus does not re-render the app.
- `src/api/client.ts`: `onOrgForbidden(handler)` registers a callback and returns the unregister function; a new middleware calls it on a 403 from a path under `/organizations/{id}` with an `Authorization` header.
  `AuthProvider` registers it on mount and removes it on unmount.

## 3. Access (`src/app/access.ts`)

- `Access = "everyone" | "siteAdmin" | { permission: OrgPermission }`.
- `Viewer = { isSiteAdmin: boolean; permissions: ReadonlySet<OrgPermission> }`; `useViewer` reads `useOrgPermissions()`.
- Routes (`App.tsx`): `/stats` `stats:view`, `/events` `events:view_all`, `/organizations` and `/organizations/:orgId` `members:manage`.
- Nav (`navItems.ts`): the same permissions.

## 4. Gates (spec 2.4)

Prop names say the permission they carry; a prop that carried `isOrgAdmin` for two things splits in two.

| Where                                                                                               | Today                                         | After                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MeetupToolbar`                                                                                     | `isOrgAdmin`                                  | `canManage` (`meetups:manage`: payment toggle, finalize), `canImport` (`meetups:import`: sync), `canCheckIn` (`door:checkin`: walk-in). Renders nothing when there is nothing to show                                                        |
| `MeetupSummary`                                                                                     | `isOrgAdmin`                                  | `canRefreshWeather` (`meetups:manage`)                                                                                                                                                                                                       |
| `MeetupDetailPage`                                                                                  | location, notice, flags down                  | `canEditLocation` `meetups:manage`, notice `registrations:review`, row context below                                                                                                                                                         |
| `WeatherEventView`                                                                                  | `useIsOrgAdmin`                               | `useCan("meetups:manage")`                                                                                                                                                                                                                   |
| `GuestListMeetup.isOrgAdmin`                                                                        | one flag                                      | `canCheckIn`, `canManagePayments`, `canSetGuestType` (computed once per page, not per row: the list holds 1000+)                                                                                                                             |
| `CheckInButton`, undo check-in (`GuestTableRow`, `GuestCardStatuses`), `MeetupGuestCard` steps band | no gate                                       | `ctx.canCheckIn`                                                                                                                                                                                                                             |
| `GuestRowActions` type menu                                                                         | `ctx.isOrgAdmin`                              | `ctx.canSetGuestType` (`door:guest_type`)                                                                                                                                                                                                    |
| `canMarkPaid`, `PaymentStatus` undo, `GuestCardStatuses` undo payment                               | `isOrgAdmin`                                  | `canManagePayments` (`payments:manage`); `PaymentStatus` prop `canUndoPayment`                                                                                                                                                               |
| `RegistrationRequestsTab` / `RegistrationRequestCard`                                               | `isAdmin`                                     | `canReview` (`registrations:review`: decide, contacted, the "an admin decides" line) and `canSeeContact` (`guests:contact`: phone, Telegram)                                                                                                 |
| `MeetupRow`, `FeaturedMeetup`, `DashboardPage` refresh interval                                     | `useIsOrgAdmin`                               | `useCan("registrations:review")`                                                                                                                                                                                                             |
| `DashboardPage` and `MeetupsPage` "New meetup" (header and empty state, `?new=1`)                   | no gate                                       | `meetups:import`                                                                                                                                                                                                                             |
| `GuestsPage`                                                                                        | one `isOrgAdmin` for both tabs and the dialog | add guest and refresh from Mazmo `guests:edit`, `AddGuestDialog canEditContact` `guests:contact`; the tabs read their own permissions                                                                                                        |
| `AllGuestsTab` -> `DirectoryRow` -> `DirectoryRowActions`                                           | `isOrgAdmin`                                  | tab calls `useCan` once; rows get `canSeeContact`, `canEdit` (edit, link, unlink), `canBan`                                                                                                                                                  |
| `VantedGuestsTab`                                                                                   | `isOrgAdmin`                                  | `canUnban` from `useCan("guests:ban")`                                                                                                                                                                                                       |
| `GuestDetailPage` -> `GuestProfileActions`                                                          | `isOrgAdmin`                                  | `canEdit` (edit, link, unlink), `canBan`, `canMerge`                                                                                                                                                                                         |
| `GuestDialog`                                                                                       | `useIsOrgAdmin`                               | `EditGuestDialog canEditContact` `guests:contact`, `LinkMazmoDialog canMerge` `guests:merge`; `EditGuestDialog` also gets `canMerge` for its conflict notice (hardcoded `true` today, which was right only because only admins edit contact) |
| `MergeGuestsPage`                                                                                   | `useIsOrgAdmin`                               | `guests:merge`                                                                                                                                                                                                                               |
| `ProfileIds`                                                                                        | `useIsOrgAdmin`                               | `guests:contact`                                                                                                                                                                                                                             |
| `OrganizationDetailPage`                                                                            | mounts both sections always                   | `MembersSection` only with `useCan("members:manage", orgId)`; `ApiTokensSection` gets `canManage` from `useCan("api_tokens:manage", orgId)`: without it the list is not requested and the existing "forbidden" line shows                    |
| Org create and edit, global staff                                                                   | site admin                                    | unchanged                                                                                                                                                                                                                                    |

## 5. "Oculto" (spec 9.4)

`AdminOnlyValue` becomes `RestrictedValue`: text "Hidden" / "Oculto", with `title` and an `aria-label`-free accessible description: "Your role cannot see contact details" / "Tu rol no tiene permiso para ver datos de contacto".
A `span` cannot take `aria-label` (CLAUDE.md), so the long text goes in an `sr-only` span next to the visible word, and `title` gives the mouse tooltip.
`data-cy="admin-only"` becomes `restricted-value`; every spec that reads it changes.

## 6. Tests

- Vitest: `permissions.test.ts` (catalog, fallback for ADMIN and STAFF without `permissions`, site admin, custom role, other org by id, no membership), `OrgContext.test.tsx` (`useCan` with and without `orgId`), `coalescedRefresh.test.ts`, `AuthContext` refresh (403 middleware wiring, visibility, 403 on userinfo signs out), `navItems.test.ts`.
- Equivalence table test (`src/app/equivalence.test.ts`): for ADMIN, STAFF and SITE_ADMIN, both with `permissions` and with the field removed (legacy), every gate's permission resolves to what the old rule gave (`isOrgAdmin` for the admin gates, `true` for the "no gate today" rows), and the routes and nav items match the old lists.
- Cypress component: each component whose test passed `isOrgAdmin` now passes the permission props; each "no gate today" row gets a case without the permission (check-in, walk-in, sync, new meetup, add guest, edit, link and unlink, refresh from Mazmo), mounted with a custom-role user (`cy.mount` gets a `user` option like `cy.loginAs`).
- Smoke (real backend): `cypress/e2e/smoke/cashier.cy.ts`: `e2e-caja` marks a fee paid and does not see add guest, sync or new meetup.
- Full checks from CLAUDE.md: `npm run check`, `test:run`, `test:ct`, `test:e2e`, `build`.

## 7. Docs

`CLAUDE.md` Cypress traps that name `useIsOrgAdmin` and `admin-only` are updated; `cypress/README.md` if it names them.

## 8. From the plan review

- A refresh that ends after a sign-out (or a sign-in as someone else) keeps the current state: `setUser` keeps `prev` when it is `null` or another user id. Vitest case for it.
- `MeetupToolbar` counts the finalized note as content: STAFF still sees it on a finalized meetup.
- `ApiTokensSection` without `api_tokens:manage` shows the "forbidden" line straight away (a disabled query stays pending, so `forbidden` is `!canManage || error is ApiTokensForbiddenError`).
- The unlink hint in `GuestProfileActions` follows `canEdit` like its button.
- Specs that change: `organization-detail.cy.ts` (members 403 case becomes "section not shown" for a non-admin org), `ApiTokensSection.cy.tsx` 403 case (no request without the permission), and every spec that stubs a 403 on an org route now also sees a `GET /auth/userinfo` (already stubbed by `stubSessionRequests`).
- The one visible change for system roles: an admin of org A who is staff of org B no longer sees a members error on `/organizations/B`; the section is not mounted (spec 2.4). The PR body says so.
- Strings that still say "admin" (`requestAdminDecides`, `mergeAdminOnly`, `weatherNoLocationStaff`, `apiTokensForbidden`) stay: they are true for system roles, and PR 5 rewords them together with the roles UI.
- `navItems.test.ts` gets a custom-role case.

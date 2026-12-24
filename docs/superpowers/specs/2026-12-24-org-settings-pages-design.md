# Organization settings as pages (Discord style)

## Intent

The organization page (`/organizations/:orgId`) stacks three sections in one column: members, roles (with the whole permission list of the selected role open), and API tokens.
On a phone you scroll through every Admin switch before you reach the tokens.
Creating a token starts with nine template cards full of permission chips, and the owner could not tell what each card meant or what the dialog was doing.
The token table has five columns and four buttons per row, which does not fit a phone.

The owner wants it to work like Discord's settings: a short menu, one screen per section, and items you open and edit in place.

## Goals

- The org page is a menu: Members, Roles, API tokens. Each opens its own screen.
- Roles: a list of roles; a role opens its own screen with its permissions.
- API tokens: a simple list; a token opens its own screen where it is edited in place and saved with the same save bar as roles. A new token uses the same screen, empty.
- No template cards and no chips. Templates become an optional "Start from a template" select above the permission grid.

## Non-goals

- No backend change. There is no `GET /organizations/{org_id}/api-tokens/{id}`: the token screen reads the token from the list query (`useApiTokens`).
- No change to what a role or a token can do, to the permission catalog, or to the rules in `lib/tokenGrid.ts`, `lib/tokenForm.ts`, `lib/rolePermissions.ts`.
- No explanation text of what a token is (the owner asked to leave it out).

## Anti-goals

- A sub-screen the user cannot reach on a phone, or that loses unsaved edits without asking.
- Showing a section entry that answers 403 when opened.

## Approaches

- **A. Shrink the current dialog.** Drop the cards step, keep a 3-step wizard. Smallest change, but still a wizard in a dialog and the table stays too wide.
- **B. Each token gets its own screen, like a role (chosen).** One form, in place, with the roles save bar. Matches Discord and the roles UI the owner is fine with. Picked by the owner.

## Design

### Routes

All under the existing `OrganizationDetailPage`, which stays keyed by `orgId`.
Nested routes in `app/App.tsx`:

| Path                                    | Screen                                                     |
| --------------------------------------- | ---------------------------------------------------------- |
| `/organizations/:orgId`                 | Header (name, slug, edit org for site admins) and the menu |
| `/organizations/:orgId/members`         | `MembersSection` as it is today                            |
| `/organizations/:orgId/roles`           | Role list                                                  |
| `/organizations/:orgId/roles/:roleId`   | One role                                                   |
| `/organizations/:orgId/tokens`          | Token list                                                 |
| `/organizations/:orgId/tokens/new`      | New token                                                  |
| `/organizations/:orgId/tokens/:tokenId` | One token                                                  |

The route gate stays as it is: the whole `/organizations/:orgId/*` tree is behind `members:manage` in the active org (`app/App.tsx:76-81`, `app/access.ts`). The nested routes go under that same gate, either as child routes with an `<Outlet>` in `OrganizationDetailPage` or as `/:orgId/*` with child `<Routes>`; `key={orgId}` stays on the parent.
Every sub-screen has a back arrow to its fixed parent path (not history back: a deep link would leave the app) and a heading (h1) with the section or item name. The menu keeps today's arrow to `/organizations`; `OrgHeader` gets the back target and label as props.
A deep link to a screen the user has no permission for, or to a role or token that does not exist, shows a short "not found / no access" line with a link back to the menu.

### The menu

```
<- Club Vanta              [Editar organizacion]
   club-vanta
-----------------------------------------------
Miembros                                     >
Roles                                        >
Tokens de API                                >
```

A list of full-width rows (links), with a chevron.
Members shows only with `members:manage`, Roles only with `roles:manage` (both as today, `OrganizationDetailPage.tsx:41,44`), API tokens only with `api_tokens:manage`.
That last one is a change: today the tokens section always renders and shows `apiTokensForbidden` (`ApiTokensSection.tsx:53-81`). The token screens keep that line for a direct link without the permission and for a 403 that arrives after the session loaded (`ApiTokensForbiddenError`).
No counts on the rows: they would cost three requests for the menu alone.

### Roles

`/roles`: the role list (`RoleList` today, buttons with `onSelect`, `RoleList.tsx:28-32`, which become `<Link>` rows), with "Nuevo rol" at the top. Each row shows name and member count and links to `/roles/:roleId`. `/roles` is the list alone at every width, no redirect.

`/roles/:roleId`: `RoleDetail` with the permission groups, the delete action, and the `UnsavedChangesBar`.
On desktop (`md` and up) the role list stays at the left of the detail, as today, so switching roles does not need the back arrow.
On phones only the detail shows; `RolePicker` goes away.
The Admin role shows no switches: only the line that Admin always has every permission (today it renders every switch, on and locked).
Unsaved changes: switching role is a navigation now, so the existing `useBlocker` in `useRoleDraft` (`useRoleDraft.ts:42-45`) covers it with `DiscardChangesDialog`. The in-page `discard` dialog state for switching roles goes away.
Trap: on desktop the list and the detail stay mounted across `:roleId`, and the draft is stored by role id (`useRoleDraft.ts:28-36`). Today proceeding only calls `blocker.proceed()` (`RolesSection.tsx:181`), which was safe because leaving unmounted the section. Now it has to call `discard()` before `proceed()`, and the role screen is keyed by `roleId`, or going back to a role brings back the changes the user threw away. A test covers it.
Only one draft (role or token) is ever mounted, because React Router allows one active blocker.
Creating a role navigates to its new screen.

### API tokens list

`/tokens`: "Nuevo token" at the top, then one row per token:

```
Sitio club-vanta.com                         >
Activo · Ultimo uso: nunca
```

Name, status, and last use (or expiry when it has one). The whole row links to `/tokens/:tokenId`. No chips: `TokenPermissionChips` (used only by `ApiTokenRow.tsx:55` and `TokenStartStep.tsx:41`) is deleted.
Loading, error with retry, and empty states as the table has today.

### Token screen (`/tokens/new` and `/tokens/:tokenId`)

One scrolling form, in this order:

1. **Nombre**: the input.
2. **Permisos**: on a new token only (as today, where edit skips the start step), a select "Empezar desde una plantilla" with the catalog templates by label. Then `TokenPermissionGrid` unchanged. Today `pickTemplate` replaces the whole form (`ApiTokenDialog.tsx:117-131`, `formFromTemplate` in `tokenForm.ts`). Now a template sets the permissions and the expiry (`expiresInDays`, which keeps contact templates valid), fills the name only while it is empty, and leaves the IP fields alone. If permissions or expiry already have changes, it asks first with the existing token discard confirm (`ConfirmDialog` with `tokenDiscardTitle`). The template also keeps driving the suggestions of `TokenRestrictionsStep` (`suggestFixedIp`, `expiresInDays`).
3. **Restricciones**: the IP and validity fields of `TokenRestrictionsStep`, always visible (not collapsed: an expiry error such as `tokenContactExpiry` blocks Save and must be in sight). Each problem shows next to its field, as today.
4. **Avisos**: the `tokenWarnings` the summary step shows today (`tokenForm.ts:194-212`: contact access, no expiry, edit without an IP filter, losing a create permission) move to a block right above the token actions, visible whenever they apply. They do not block Save.
5. **Token actions** (existing token only), at the bottom, as in Discord: Rotar, Desactivar or Activar, Borrar. They reuse `RollApiTokenDialog` and `DeleteApiTokenDialog`; the toggle moves from `ApiTokensSection.tsx:139-147`. Delete gets an `onDeleted` prop (today `onClose` serves cancel and success, `DeleteApiTokenDialog.tsx:24,41,48`) and then navigates back to `/tokens`. These actions work with unsaved changes in the form: they do not touch it, and the list refetch they cause does not reset the draft (the draft starts from the token once, keyed by token id, like `useRoleDraft`). Rotate keeps the id, so the URL stays valid.

Saving: the `UnsavedChangesBar` appears as soon as the form differs from its start (empty for a new token).
Save is disabled while any problem exists: name required, the permissions problem (`reason`, `ApiTokenDialog.tsx:90-94`), or any `formProblems` entry (`tokenForm.ts:132-191`). The bar says why, next to the button, pointed to with `aria-describedby`; the field problems also show next to their fields.
Editing: the bar shows only while the form differs from the token (today's `unchanged`, `ApiTokenDialog.tsx:85-86`).
The summary step goes away: the screen itself is the summary.
New token: Save creates it, shows `ApiTokenSecretDialog` once, and on close replaces the URL with `/tokens/:newId`. The list refetch after create (`useApiTokens.ts:84`) may not be back yet: seed the list cache with the created token (`ApiTokenCreated` has `id`) so the screen never flashes "not found".
Leaving with unsaved changes asks through `useBlocker`, like roles.

### Removed

`TokenStartStep`, `TokenPermissionChips` (if nothing else uses it), `TokenSummaryStep`, the step machinery of `ApiTokenDialog`, `RolePicker`, the token `Table` and `ApiTokenRow` as a table row.
Their i18n keys that become unused are deleted in both languages.

## Left to the builder

- File split between `features/organizations/` pages and components, within the 300-line limit.
- Whether the token draft lives in a `useTokenDraft` hook mirroring `useRoleDraft` (likely).
- Exact copy for new strings (both languages, voseo in Spanish).
- Tests: Cypress component tests for each new screen (loading, error, empty, no access), and an E2E flow per area at 375px: open the menu, open a role and toggle, create a token, edit a token, leave with unsaved changes.

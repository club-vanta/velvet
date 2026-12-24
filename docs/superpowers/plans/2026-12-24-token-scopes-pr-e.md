# Token scopes PR E (Velvet): permission grid, templates, restrictions and token actors

Spec: `alter-tracker-backend/docs/superpowers/specs/2026-12-22-api-token-scopes-design.md`, sections 4, 5, 9, 13, 14, 15.2 and row E of 17.
Backend PRs A, B and C are in production. PR D (guest routes) is not: a token with `guests:edit`, `merges:edit` or `contact:edit` gets 401 on guest routes until it ships. The grid still offers them (spec 17).

## 1. Types

- `OPENAPI_SOURCE=../alter-tracker-backend/openapi.json npm run generate:api`.
- New in the types: `ApiTokenCatalog` (`permissions: ApiTokenPermissionInfo[]` with `key`, `resource: TokenResource`, `level: TokenLevel`, `implies`, `requires`, `grantable`; `templates: ApiTokenTemplate[]` with `key: string` and `permissions`; `limits` with `max_ip_entries` and `contact_max_days`), `ApiToken.not_before` and `ApiToken.ip_filter` (`{ in, not_in }`), the create and update bodies with `not_before` and `ip_filter`.
- Token actors: `CheckInResponse.checked_in_by_token`, `PaymentResponse.paid_by_token`, `BannedGuestPublic.banned_by_token`, `RegistrationRequestOut.decided_by_token` and `contacted_by_token`, `GuestDisplaynameHistoryPublic.actor_token`, `BanRowPublic.actor_token_id` and `actor_token_name`, `StaffCheckinsPublic.token_id` and `token_name`. `EventLogPublic.actor_token` is already handled (`features/events/lib/eventTypes.ts:118`).
- Factories (`src/tests/factories/`) get the new required fields with `null` defaults: `apiTokens.ts` (`not_before`, `ip_filter`), `guest.ts` (`banned_by_token`), `guests.ts` (`actor_token`), `meetups.ts` (`checked_in_by_token`, `paid_by_token`), `registrations.ts` (`decided_by_token`, `contacted_by_token`), `stats.ts` (`token_id`, `token_name`, and `actor_token_id`, `actor_token_name` on ban rows). New `makeApiTokenCatalog()` built from the real backend catalog (copied once into the factory as test data: the UI never reads it, it reads the query).

## 2. Token actors in every screen

One helper, `actorLabel(user, token, t)` in `src/domain/actor/` (used by events, guests, meetups and stats, so it is domain, not a feature): the user's name, or `"{name} (API token)"` when only a token is set, or `null`.
The existing key `eventActorToken` moves to `common.ts` as `actorApiToken`; `eventActorLabel` calls the helper.

| Screen                    | File                                                              | Field                                                                                                                                                    |
| ------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name history              | `features/guests/components/NameHistoryItem.tsx:30`               | `actor` / `actor_token`                                                                                                                                  |
| Vant alert on the profile | `features/guests/components/VantAlert.tsx:32`                     | `banned_by` / `banned_by_token`                                                                                                                          |
| Vanted list               | `features/guests/components/VantedRow.tsx:35`                     | same                                                                                                                                                     |
| Ban reason in the door    | `features/meetups/components/BanReason.tsx:27`                    | same                                                                                                                                                     |
| Request card              | `features/meetups/components/RegistrationRequestCard.tsx:120-137` | `decided_by` / `decided_by_token`, `contacted_by` / `contacted_by_token`                                                                                 |
| Stats: bans               | `features/stats/tabs/operations/BanList.tsx:43`                   | `actor_username` / `actor_token_name`                                                                                                                    |
| Stats: staff              | `features/stats/tabs/operations/StaffList.tsx:15`                 | key and `data-cy` by `user_id`, else `token-<token_id>`, else `none`; name from `username`, else `token_name` with the token marker, else "Not recorded" |
| Audit log                 | already done                                                      |                                                                                                                                                          |

`CheckInResponse` and `PaymentResponse` are not shown anywhere today (the mutations only invalidate), and the meetup guest list (`MeetupGuestPublic.rsvp`) has no checker field, so the guest list shows the check-in itself and the checker appears in the meetup activity (audit log) and staff stats. No backend change in this PR.

## 3. Catalog query

`useApiTokenCatalog(orgId)` in `features/organizations/api/useApiTokens.ts`, key `apiTokenCatalogKey(orgId)` in `src/api/queryKeys.ts`, `staleTime: Infinity` within the session is not needed: default stale time, fetched only when a create or edit dialog opens. Loading shows a skeleton in the dialog, error shows a retry alert.

## 4. Pure logic (Vitest)

`features/organizations/lib/tokenGrid.ts`:

- `TokenLevelChoice = "none" | "read" | "edit"`.
- `levelOf(selected, resource, catalog)`: the level of the resource's stored key.
- `levelsOf(resource, catalog)`: which of read and edit exist (from the catalog).
- `setLevel(selected, resource, level, catalog)` returns `{ next, changed }`. It replaces the resource's read or edit key, then repeats to a fixed point: a key whose `requires` is not in the effective set raises the required resource to that level when the change was an increase (turning on), and a stored key whose `requires` no longer holds is removed (turning off, never downgraded to read: a dropped `contact:edit` does not leave `contact:read`). `changed` lists the other resources whose level changed, in catalog order, for the note.
- `setCreate(selected, on, catalog)`: the `create` level key is exclusive (backend 422, spec 4.2). On clears every other key; any other key turned on clears it. The exclusivity comes from the level `create` in the catalog, not from a hardcoded key.
- `effectivePermissions(selected, catalog)`: stored plus `implies`, in catalog order. `impliedBy(key, selected, catalog)` for the summary note.
- `templateSelection(template, catalog)`: the template's keys normalized (an edit drops its implied read).

`features/organizations/lib/ipFilter.ts`:

- `parseCidr(text)`: `{ ok: true, value }` or `{ ok: false, error, suggestion? }`. IPv4 and IPv6 (with `::` and an embedded dotted quad), a bare address gets `/32` or `/128`, a range with host bits is an error with the network as suggestion, an IPv4-mapped IPv6 range is an error with the IPv4 range as suggestion (backend rule 9.1). Lowercase output.

`features/organizations/lib/apiTokens.ts`:

- `API_TOKEN_PERMISSIONS` becomes `{...} as const satisfies Record<ApiTokenPermission, { label: TranslationKey }>`.
- `TOKEN_RESOURCES`: `satisfies Record<TokenResource, { label, description, group }>`; `TOKEN_RESOURCE_GROUPS` in display order: Meetups and door (`meetups`, `rsvps`, `payments`, `weather`, `sync`), Guests (`guests`, `merges`, `contact`, `bans`), Registrations (`registrations`), Data (`events`, `stats`), Organization (`organization`, `members`).
- `TOKEN_TEMPLATES`: text by template key (`label`, `description`, `expiresInDays?`, `suggestFixedIp?`). An unknown key from the backend shows its key as the label.
- `notBeforeFromDate(date, time)` and `expiresAtFromDate(date, time)`: start or end of the local day without a time, the local minute with one; `toLocalDateTime(iso)` back to the two inputs.
- `tokenFormFromToken(token)` and `tokenUpdateBody(initial, form)`: the PATCH with only the fields that changed (spec 14.3); `permissions` and `ip_filter` whole when they changed.
- `validateRestrictions(form, catalog limits, now)`: `not_before < expires_at`, contact keys need an expiry within `contact_max_days`, at most `max_ip_entries` per list.

## 5. Components

`CreateApiTokenDialog` becomes `ApiTokenDialog` with `mode: { kind: "create" } | { kind: "edit"; token }`, a step state and the form state in a hook `useApiTokenForm`. Steps:

1. `TokenStartStep` (create only): template cards as buttons (name, description, the permissions as chips) and "Start from scratch".
2. `TokenPermissionsStep`: name field, then `TokenPermissionGrid`, a section per group with a `TokenResourceRow` per resource: label, description, and a radio group "No access / Read / Edit" (native radios styled as a segmented control, so keyboard and screen readers get radio semantics). A level the resource lacks is a disabled radio; a key with `grantable: false` is a disabled radio with "You cannot grant this" in its description. `registrations` adds a switch "Create from the website". The dependency note is `aria-live="polite"`, like `PermissionGroup`.
3. `TokenRestrictionsStep`: `IpListField` twice ("Allow from", "Block from"): an input with Add, client validation, entries with a remove button, the Cloudflare Worker note when `registrations:create` is on. `TokenWindowField` twice ("Valid from", "Expires"): date plus optional time, the browser time zone written beside. The template's suggestion as a hint.
4. `TokenSummaryStep`: name, effective permissions by group (implied ones with "included by Edit"), restrictions, warnings: contact, no expiry, Edit without IP filter. "Back" and "Create token" or "Save".
5. Create: `ApiTokenSecretDialog`. Edit: closes with the "Token updated" toast.

Dialog: `max-w-2xl`, the body scrolls (`max-h-[85dvh] overflow-y-auto`) so it fits a 375px phone.

`ApiTokenRow`: permission chips (first three and "+N"), "IP: N ranges", "Valid from" under the expiry, and an "Edit" action. The actions wrap on a phone.

`ApiTokensSection`: `OpenDialog` gets `{ kind: "edit"; token }`.

## 6. i18n

New module `src/lib/i18n/messages/apiTokens.ts` (registered in `translations.ts`), en and es: resources, levels, groups, permission labels, templates, steps, restrictions, summary, warnings. Existing token strings stay in `organizations.ts`.

## 7. Tests

- Vitest: `tokenGrid.test.ts` (requires turns on what is missing and raises a lower level, turning off removes dependents transitively, implied marks, `create` exclusive both ways, `grantable` passes through), `ipFilter.test.ts` (`/32`, `/128`, IPv6 forms, host bits with suggestion, mapped range, garbage), `apiTokens.test.ts` (dates, update body only changed fields, validation).
- Cypress component: `ApiTokenDialog.cy.tsx`: each template fills the grid; the summary shows the three warnings; create sends the exact body; edit sends only what changed (`permissions` and `ip_filter` whole); renaming an expired token sends only `name`; catalog loading and error; `grantable: false` disabled; axe on every step; a 375px case. `ApiTokenRow.cy.tsx` with chips, IP and window. The actor components: a token actor case in each existing spec (`NameHistoryItem`, `VantAlert`, `VantedRow` or its list, `BanReason`, `RegistrationRequestCard`, `StaffList` through the operations tab, `BanList`).
- E2E: `cypress/e2e/organizations/api-tokens.cy.ts` updated to the steps (stub the catalog in `stubOrganizationDetail`? No: only when the dialog opens, so a `stubApiTokenCatalog` helper used by the token spec), plus an edit flow.
- `stubOrganizationDetail` callers that open the dialog need the catalog stub; grep `cypress/e2e` for `api-token-new`.

## 8. Checks and manual run

`npm run check`, `test:run`, `test:ct`, `test:e2e`, `build`, smoke, one Cypress suite at a time. Local backend on a scratch Postgres (`tokens-pre-pg`, port 5434), seeded with `scripts/seed_e2e.py`; Playwright at 1280px and 375px.

## 9. Changes after the plan review

- A level whose `requires` chain holds a key with `grantable: false` is disabled too (`canGrant`), or turning it on would add a key the backend refuses with 403.
- Next and Save stay disabled while no permission is picked (`permissions: []` is a 422).
- `formProblems` checks the expiry is in the future only when it is sent, the contact limit to the second (the 365th day ends too late, the day before fits), and nothing but the permissions when an edit only renames. The date inputs have no `min`.
- IP entries: duplicates after normalization are refused, the output follows Python's compressed form, and entries of a saved token stay as the API sent them, so an untouched filter is never sent.
- Edit: the summary warns when a change removes the website form's key.
- `localFromIso` reads 00:00:00 and 23:59:59 back as "no time", so a date-only token does not show a time.
- Backend errors stay in the dialog with the hook's toast; Esc or a click outside with changes asks before discarding.
- Templates with a suggested expiry fill it in (`registrations_bot` must expire).
- `apiTokenState` has a `pending` state ("Not valid yet") before `not_before`.
- `actorName(userName, tokenName, t)` takes strings, because `BanRowPublic` and `StaffCheckinsPublic` only carry names.
- The catalog query has its own root key, so token mutations do not refetch it.
- `lib/apiTokens.ts` split into `tokenText.ts`, `tokenForm.ts`, `tokenWindow.ts`, `tokenGrid.ts` and `ipFilter.ts`. `permRegistrationsCreate` moved to the new i18n module as `tokenPermRegistrationsCreate`.
- `CheckInResponse` does feed the check-in toast (`meetups/lib/guestRow.ts`), but without the checker: the conclusion holds.

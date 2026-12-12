# Registro sin mazmo: UI y contacto solo para admins, plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** que las solicitudes de la web se revisen en Velvet con historial y marca "Ya le escribí", que solo un ADMIN las decida, y que teléfono e Instagram solo los vea y cargue un ADMIN.

**Architecture:** un PR nuevo del backend (Parte A2) redacta teléfono e Instagram al serializar, con deny por defecto, y suma "ya le escribí". Después, la Parte B de Velvet del plan original, con los cambios de este documento.

**Tech Stack:** FastAPI, SQLModel, Alembic, Pydantic v2 (backend); React, TanStack Query, Vitest, Cypress (Velvet).

**Spec:** `docs/superpowers/specs/2026-12-11-registro-sin-mazmo-ui-design.md` (en este repo), que modifica `../club-vanta-com/docs/superpowers/specs/2026-12-08-registro-sin-mazmo-design.md` y la Parte B de `../club-vanta-com/docs/superpowers/plans/2026-12-10-registro-sin-mazmo.md`. Las tareas B1 a B8 de ese plan siguen valiendo salvo donde este documento las cambia.

## Global Constraints

- Sin rayas largas ni abreviaturas latinas en código, copy, commits ni docs.
- Un recurso de otra org responde 404 sin datos.
- Teléfono e Instagram: visibles y editables solo para ADMIN de la org y SITE_ADMIN. Deny por defecto: si una respuesta no sabe el rol, los manda en `null`.
- Texto para un dato escondido: "Only visible to admins" / "Solo visible para admins".
- El backend (Parte A2) se mergea y despliega antes que Velvet; el Velvet que está en producción sigue funcionando con el backend nuevo.
- Ramas: backend `feat/contacto-solo-admins` desde `main`; Velvet `feat/registro-sin-mazmo` (ya creada).
- Cada repo sigue su `CLAUDE.md` y suma Traps si algo cuesta tiempo.

## Review Focus

1. **Un STAFF crea un guest desde el Velvet de producción** (manda `instagram_username: null`): 201, no 403. Test en A12.
2. **Un request de ADMIN y después uno de STAFF en el mismo worker:** el de STAFF no ve teléfono ni Instagram (la visibilidad no se filtra entre requests). Test en A11.
3. **Un STAFF entra por URL a `/guests/:id/merge`:** ve el aviso de solo admins, no el picker ni la comparación. Test en B3'.
4. **Dos ADMIN tocan "Ya le escribí" a la vez:** los dos reciben 200 y queda el primer contacto. Test en A13.
5. **Meetup finalizado:** la pestaña Solicitudes se ve, en solo lectura, con su historial; el POST contacted da 409 `meetup_finalized`. Tests en A13 y B5'.

---

## Parte A2: alter-tracker-backend

### Task A11: Redacción de contacto, deny por defecto

**Files:**

- Create: `app/core/contact.py`, `tests/test_contact_visibility.py`
- Modify: `app/core/deps.py` (mover `_is_org_admin` de `app/routers/events.py:200-208` como `is_org_admin`, y sumar `can_see_contact` que lo llama), `app/routers/events.py` (usa `is_org_admin` para su autorización, no `can_see_contact`, así un permiso de contacto configurable a futuro no cambia el acceso a eventos)
- Modify: `app/schemas/guests.py` (`GuestPublic`; `BannedGuestPublic` solo `instagram_username`, porque no tiene `phone` y un `field_serializer` sobre un campo que no existe rompe al importar), `app/schemas/registrations.py` (`RegistrationRequestOut.phone: str | None`), `app/schemas/events.py` (`EventLogPublic.reason`)
- Modify: los `APIRouter` de `guests`, `meetups`, `events`, `registration_requests` (dependencia a nivel router: todas sus rutas tienen `org_id`); en `organizations`, en cada ruta con `{org_id}` (todas menos `GET`/`POST /organizations/`), incluidos ban, unban y `guests/banned`. Una ruta que se olvide queda redactada, no expuesta; el recorrido como ADMIN detecta el olvido.

**Interfaces:**

- Produces:
  - `is_org_admin(user: User, org_id: uuid.UUID, session: Session) -> bool` y `can_see_contact(user: User, org_id: uuid.UUID, session: Session) -> bool` (hoy devuelve `is_org_admin(...)`) en `app/core/deps.py`.
  - `CONTACT_VISIBLE: ContextVar[bool]` (default `False`) en `app/core/contact.py`, y `async def contact_scope(org_id: uuid.UUID, user: User = Depends(get_approved_user), session: Session = Depends(get_session)) -> None` que lo fija con `can_see_contact`. Es `async` a propósito: FastAPI corre las dependencias sync en un threadpool con una copia del contexto, y el valor no llegaría a la serialización.
  - `contact_value(value: str | None) -> str | None` (devuelve `None` si `CONTACT_VISIBLE` es falso) y `redact_phone_in_reason(reason: str | None) -> str | None` (si es falso, reemplaza todo `\+[\d*]{4,}` por `[hidden]`: `mask_phone`, `app/services/phone.py:42-43`, no pone `*` en números de 8 caracteres o menos, así que el patrón no puede exigir asteriscos). El `reason` redactado queda "Phone set to [hidden]"; el spec se ajusta a eso.
  - `@field_serializer("phone", "instagram_username")` en `GuestPublic`, `@field_serializer("instagram_username")` en `BannedGuestPublic`, `@field_serializer("phone")` en `RegistrationRequestOut`, `@field_serializer("reason")` en `EventLogPublic`. La redacción ocurre al serializar, así cubre los tres caminos (ORM con `response_model`, `model_validate`, armados a mano) y nunca toca el ORM.

- [ ] **Step 1: Tests** en `tests/test_contact_visibility.py`, con un guest con `phone="+5491155551234"` e `instagram_username="nube"`, un RSVP, un ban, una solicitud y un `GUEST_PHONE_CHANGED`:
  - `test_staff_never_sees_contact`: como STAFF, recorre ficha, lista de guests, directorio, `by-mazmo-handle`, link y unlink de mazmo, lista de guests del meetup, check-in y deshacer, `add-walkin`, `PATCH` de displayname, `guests/banned`, solicitudes y eventos de guest/meetup; en cada cuerpo JSON (recorrido recursivo) no aparece `"+5491155551234"`, ni `"nube"` como valor de `instagram_username`, ni `"5555"` en un `reason`.
  - `test_admin_sees_contact`: el mismo recorrido más los endpoints de ADMIN (tipo de guest, pago y deshacer, ban, unban, fusión), como ADMIN y como SITE_ADMIN; aparecen. Es el test que detecta una ruta sin `contact_scope`.
  - `test_short_phone_is_redacted_in_reason`: un `GUEST_PHONE_CHANGED` con un número de 8 caracteres no muestra ningún dígito a un STAFF.
  - `test_visibility_does_not_leak_between_requests` (Review Focus 2): GET de ficha como ADMIN, después como STAFF con el mismo `client`: el segundo tiene `phone is None`.
  - `test_redaction_never_writes_the_db`: después de un GET como STAFF, `session.get(Guest, id).phone == "+5491155551234"`.
- [ ] **Step 2:** `uv run pytest tests/test_contact_visibility.py -q`. Expected: FAIL.
- [ ] **Step 3: Implementar** según Interfaces. `events.py` usa `can_see_contact` donde usaba `_is_org_admin`.
- [ ] **Step 4:** `uv run pytest -q` completo. Expected: PASS (los tests existentes de ADMIN siguen viendo el contacto; si uno de STAFF esperaba el teléfono, se corrige el test, no la regla).
- [ ] **Step 5: Commit** `feat(guests): only org admins see a guest's phone and Instagram`.

### Task A12: Solo un ADMIN carga teléfono e Instagram

**Files:**

- Modify: `app/routers/guests.py` (`POST /guests/mazmo`, `POST /guests/manual`, `PATCH /guests/{id}`)
- Test: `tests/test_contact_visibility.py`

**Interfaces:**

- Consumes: `can_see_contact` (A11).
- Produces: 403 `{"detail": "contact_admin_only"}` cuando quien no es ADMIN manda un `instagram_username` no nulo en un alta, o la clave `phone` o `instagram_username` en el PATCH (`"phone" in payload.model_fields_set`; el argumento se llama `payload`, `guests.py:797`).

- [ ] **Step 1: Tests:** STAFF alta manual con `instagram_username: null` da 201 (Review Focus 1); con `"nube"` da 403 `contact_admin_only`; con `"@"` también 403 (después de `_strip_leading_at` no es nulo; Velvet manda `trim() || null`, `AddGuestDialog.tsx:27`); PATCH con `{"displayname": "X"}` da 200; con `{"phone": null}` da 403; ADMIN con lo mismo da 200/201.
- [ ] **Step 2:** correr, FAIL. **Step 3:** implementar. **Step 4:** `uv run pytest -q`, PASS.
- [ ] **Step 5: Commit** `feat(guests): only org admins set a guest's phone and Instagram`.

### Task A13: Decidir solo ADMIN, fusión solo ADMIN, "ya le escribí"

**Files:**

- Create: `alembic/versions/0032_registration_contacted.py`, `tests/test_migration_0032.py` (como `test_migration_0031.py`)
- Modify: `app/models/models.py` (`RegistrationRequest.contacted_at`, `contacted_by_id`; `EventType.REGISTRATION_CONTACTED`)
- Modify: `app/schemas/registrations.py`, `app/routers/registration_requests.py`, `app/services/registrations.py`, `app/routers/guests.py` (merge)
- Modify: `openapi.json`, `app/openapi_examples/` si hay ejemplos de solicitudes, `CLAUDE.md`
- Test: `tests/test_registration_requests.py` (o el archivo de solicitudes existente), `tests/test_guest_merge.py`

**Interfaces:**

- Produces:
  - `RegistrationRequestOut` suma `decided_by: CheckedInByPublic | None`, `contacted_at: datetime | None`, `contacted_by: CheckedInByPublic | None` (reusa `CheckedInByPublic`, `schemas/guests.py:163-169`, que ya es `{id, username}`; se mantiene `decided_by_id`). La lista carga los usuarios de todas las filas en una sola consulta (`_out`, `registration_requests.py:45`, arma cada fila a mano: nada de una consulta por fila).
  - `POST .../registration-requests/{request_id}/contacted` con `get_org_admin` -> 200 `RegistrationRequestOut`. 409 `not_approved` si no está aprobada, `meetup_finalized` si el meetup está finalizado. Si ya tiene `contacted_at`, no cambia nada y responde 200 (Review Focus 4: `UPDATE ... WHERE contacted_at IS NULL`). La primera vez registra `REGISTRATION_CONTACTED` sin teléfono en `reason`.
  - approve, reject y merge pasan de `get_org_member` a `get_org_admin`.

- [ ] **Step 1: Tests:** STAFF approve/reject/contacted/merge dan 403; ADMIN contacted sobre aprobada da 200 con `contacted_by.username`; segunda llamada da 200 con el mismo `contacted_at`; sobre pendiente 409 `not_approved`; meetup finalizado 409 `meetup_finalized`; otra org 404; `decided_by.username` presente al aprobar; migración ida y vuelta.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `uv run pytest -q`, PASS, y regenerar `openapi.json` como dice el `CLAUDE.md` del backend.
- [ ] **Step 5: Commit** `feat(registrations): only admins decide, merge and mark a request as contacted`.

### Task A14: PR, revisión y merge del backend

- [ ] Lo que corre CI localmente (según `CLAUDE.md` del backend), push, PR contra `main` que explique la regla de contacto y el orden de deploy.
- [ ] Un agente revisa el diff contra este plan y el spec (correctitud, endpoints sin cubrir, filtración entre requests). Corregir lo real.
- [ ] CI verde, merge a `main` (autorizado por el usuario el 2026-12-11), y confirmar que el deploy automático terminó y que `GET /health` responde.

---

## Parte B: Velvet, cambios sobre B1 a B8 del plan original

Se ejecutan B1 a B8 del plan original en orden, con estos agregados. Donde dicen "STAFF" o "ADMIN" se usa `useIsOrgAdmin()`.

### B1'

- Tipos con `npm run generate:api` (el backend ya está en `main`), no desde la rama local. `makeRegistrationRequest` acepta `phone: null`, y suma `decided_by: null`, `contacted_at: null`, `contacted_by: null`.

### B2': contacto solo para ADMIN

**Files extra:** Create `src/components/AdminOnlyValue.tsx` y `.cy.tsx`. Modify `ProfileIds.tsx`, `EditGuestDialog.tsx`, `GuestDialog.tsx` (arma `EditGuestDialog`, `:24`), `AddGuestDialog.tsx`, `GuestsPage.tsx` (arma `AddGuestDialog`, `:49`), `DirectoryRow.tsx`, `DirectoryToolbar.tsx`, `src/lib/i18n/messages/common.ts` (o el módulo compartido existente).

**Interfaces:**

- `AdminOnlyValue()`: `<span data-cy="admin-only" className="text-xs text-muted-foreground italic">` con `onlyVisibleToAdmins`.
- `ProfileIds` llama `useIsOrgAdmin()` adentro (lo renderiza `IdentityCard.tsx:88` dentro de `GuestProfile`, con dos llamadores; así no se pasa un flag por tres capas).
- `EditGuestDialog` y `AddGuestDialog` reciben `canEditContact: boolean` desde `GuestDialog` y `GuestsPage`; sin él no renderizan los campos ni mandan las claves (`AddGuestDialog` omite `instagram_username`).
- `DirectoryToolbar` recibe `canSeeContact: boolean` y, sin él, no ofrece el orden `"instagram"` de `DIRECTORY_SORT_KEYS` ni el filtro de Instagram. `viewDirectory` no cambia (el estado de orden y filtro es local, `useDirectoryView.ts:24-30`, no viene de la URL). `DirectoryRow` muestra `AdminOnlyValue` en la celda de Instagram a un STAFF.

- [ ] Tests: `EditGuestDialog.cy.tsx` `hides phone and Instagram from staff` (no existen `edit-guest-phone` ni el campo de Instagram; el PATCH no tiene esas claves); `AddGuestDialog.cy.tsx` igual con el body exacto sin `instagram_username`; `ProfileIds` como STAFF muestra dos `admin-only`; `DirectoryToolbar.cy.tsx` sin `canSeeContact` no ofrece el orden ni el filtro de Instagram; `DirectoryRow.cy.tsx` como STAFF muestra `admin-only` en Instagram.
- [ ] E2E existentes que hoy entran como STAFF y cargan contacto pasan a `cy.loginAs("orgAdmin")`, con un caso STAFF cada uno: `cypress/e2e/guests/add-guest.cy.ts:39` (el STAFF no ve `add-guest-instagram-*` y el body no tiene la clave), `cypress/e2e/guests/edit-guest.cy.ts:37` (incluido el test de teléfono de B2 paso 6).
- [ ] Commit junto con B2.

### B3': fusión solo ADMIN

- [ ] `GuestProfileActions` muestra `guest-profile-merge` solo a ADMIN. `MergeGuestsPage` para un STAFF renderiza solo un aviso (`merge-admin-only`, "Only an admin of this organization can merge guests." / "Solo un admin de esta organización puede fusionar guests."). `GuestConflictNotice` recibe `canMerge`; sin él, en vez del link muestra `mergeAskAdmin` ("An admin can merge them." / "Un admin puede fusionarlos.").
- [ ] Tests: `MergeGuestsRoute.cy.tsx` `tells staff that only admins merge` (Review Focus 3: no hay `merge-picker` ni `merge-confirm`); `LinkMazmoDialog.cy.tsx` como STAFF con `mazmo_taken` muestra `mergeAskAdmin` sin link.
- [ ] Commit junto con B3.

### B5': solicitudes con historial y "Ya le escribí"

Reemplaza las decisiones 4, 5 y 6 del plan original.

**Interfaces:**

- `useRegistrationRequests(orgId, meetupId, enabled)` pide **sin** `status`.
- `RequestFilter = "pending" | "approved" | "rejected" | "expired"`; `groupRequests(requests: RegistrationRequestOut[]): Record<RequestFilter, RegistrationRequestOut[]>` y `splitApproved(approved): { toContact; contacted }` en `src/features/meetups/lib/registrationRequests.ts` (Vitest). Orden: pendientes de la más vieja a la más nueva (se atienden en orden de llegada), el resto de la más nueva a la más vieja.
- `useMarkContacted(orgId, meetupId)`: `useMutation<RegistrationRequestOut, Error, string>` sobre `POST .../contacted`; invalida `registrationRequestsKey` en éxito y en cualquier 409 (como approve). 409 `meetup_finalized` -> `t("requestMeetupFinalized")`, `not_approved` -> `t("requestAlreadyDecided")`.
- Props finales, reemplazan las del plan original: `RegistrationRequestCard({ request, meetup, isAdmin, readOnly, deciding, marking, onApprove, onReject, onMarkContacted })`. `readOnly` es meetup finalizado; `canDecide` desaparece y su test original ("no buttons when `canDecide={false}`") pasa a `readOnly`. El test original "approves and offers WhatsApp" ya no usa estado local (decisión 6 descartada): el stub de la lista refrescada devuelve la solicitud como aprobada. STAFF: teléfono con `AdminOnlyValue`, sin botones, línea `requestAdminDecides` ("An admin approves or rejects." / "Un admin aprueba o rechaza."). Aprobada sin contacto (ADMIN, no `readOnly`): `whatsapp-button` y `request-mark-contacted` (`markContacted`: "I wrote to them" / "Ya le escribí"). Aprobada con contacto: `request-contacted` con `contactedBy` ("Written by {0}, {1}" / "Escrito por {0}, {1}") y `whatsapp-button` con texto `writeAgain` ("Write again" / "Escribir de nuevo"). Aprobada muestra `approvedBy` ("Approved by {0}" / "Aprobó {0}").
- La pestaña Solicitudes se ve siempre. Filtros `request-filter-<filter>` con conteo; `expired` solo si hay. Aprobadas se divide en `requests-to-contact` ("Not written to yet" / "Falta escribirles") y `requests-contacted` ("Written to" / "Escritas").
- `GuestProfileSheet` muestra `WhatsAppButton` solo si `guest.guest.phone` no es `null`.

- [ ] Tests extra: `registrationRequests.test.ts` para `groupRequests` y `splitApproved` con valores exactos; `RegistrationRequestCard.cy.tsx` `staff sees no phone and no buttons`, `marks a request as contacted` (body vacío, request a `/contacted`), `shows who wrote` (texto exacto con `formatDateTime`), `finalized meetup is read-only` (Review Focus 5); `RegistrationRequestsTab.cy.tsx` `filters and counts` y `shows the tab history on a finalized meetup`.
- [ ] E2E del plan original, con el flujo principal como `cy.loginAs("orgAdmin")`, más: como STAFF, la pestaña no tiene `request-approve` y el teléfono es `admin-only`.
- [ ] Commit junto con B5.

### B6': aviso dentro del meetup, solo ADMIN, dashboard en vivo

- `PendingRequestsNotice({ count, action }: { count: number; action: { onReview: () => void } | { to: string } })`: reemplaza la firma de B5 original. Con `onReview`, "Revisar" es un botón (detalle del meetup, cambia la pestaña); con `to`, es un `Link` (dashboard). Se exporta desde `src/features/meetups/index.ts`.
- En el detalle va dentro de `MeetupHeader` (nueva prop opcional `notice?: ReactNode`, renderizada sobre la banda del toolbar). En el dashboard va dentro de la tarjeta de `FeaturedMeetup` con `to: /meetups/<id>?tab=requests`; `FeaturedMeetup` **no** lleva `PendingRequestsBadge` (se descarta ese punto y su test de la B6 original).
- `PendingRequestsBadge` en `MeetupRow`, que ya usa `RecentMeetups` (`RecentMeetups.tsx:67`). Texto visible "{N} pending" / "{N} pendientes" (`pendingBadge`) más un `sr-only` " (sign-up requests)" / " (solicitudes)", así el nombre accesible contiene el texto visible.
- Aviso y badge solo con `useIsOrgAdmin()`.
- `useOrgMeetups(orgId, options?: { refetchInterval?: number })`; `DashboardPage` pasa `60_000` solo si `useIsOrgAdmin()`.
- [ ] Tests extra: `FeaturedMeetup.cy.tsx` `shows the pending requests inside the card` (`pending-requests-notice` es descendiente de `dashboard-featured` y su link va a `/meetups/m-1?tab=requests`) y `hides them from staff`; `MeetupRow.cy.tsx` igual para el badge, con el nombre accesible exacto. `cypress/e2e/dashboard/featured-meetup.cy.ts:37` entra como STAFF: el caso de pendientes nuevo usa `cy.loginAs("orgAdmin")`.
- [ ] B6 lo implementa Haiku con la tarea original más este bloque; reviso el diff antes del commit.

### B7'

- Suma `REGISTRATION_CONTACTED` (`eventRegistrationContacted`, outline, "Contacted on WhatsApp" / "Contactado por WhatsApp") a `EVENT_TYPES` y a `FILTER_EVENT_TYPES`. Haiku, como B6.

### B8'

- Revisión visual a 375 px y escritorio como ADMIN y como STAFF (`cy.loginAs` con cada rol en modo e2e): pestaña con filtros, aprobadas, ficha con `admin-only`, dashboard con el aviso en la tarjeta. El PR dice que depende del PR del backend (ya mergeado) y que el texto de WhatsApp es un marcador a reemplazar antes de mergear.

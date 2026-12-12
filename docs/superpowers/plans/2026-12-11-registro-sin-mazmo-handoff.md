# Traspaso: Velvet, Parte B del registro sin mazmo

Escrito el 2026-12-11, actualizado al cerrar B7.

## Prompt para la sesión nueva

```
Seguimos con /anotate: Parte B (Velvet) del registro sin mazmo. Leé primero
docs/superpowers/plans/2026-12-11-registro-sin-mazmo-handoff.md y seguí con B8.
```

## Qué leer, en este orden

1. `docs/superpowers/specs/2026-12-11-registro-sin-mazmo-ui-design.md`: manda sobre el spec y el plan originales.
2. `docs/superpowers/plans/2026-12-11-registro-sin-mazmo-ui.md`: de la Parte B, los cambios B1' a B8'.
3. `../club-vanta-com/docs/superpowers/plans/2026-12-10-registro-sin-mazmo.md`, solo por rango (offset/limit): "Contrato entre repos" (líneas 32 a 79) y la Parte B (líneas 753 a 1179). B2 empieza en 838, B3 en 894, B4 en 955, B5 en 1011, B6 en 1080, B7 en 1116, B8 en 1151.

## Backend: terminado

PR #44 mergeado en `main` (`122647e`) y desplegado. El 2026-12-11, `GET /health` respondió 200 `healthy` y el `openapi.json` de producción ya tiene `/contacted`. No queda nada del backend.

Hasta que salga el Velvet nuevo, en producción un STAFF ve teléfono e Instagram vacíos y recibe 403 `contact_admin_only` si carga Instagram.

Diferencias con el plan que le importan a Velvet:

- `RegistrationRequestOut.phone` es `string | null`, y suma `decided_by`, `contacted_at`, `contacted_by` (`{id, username} | null`).
- `POST .../registration-requests/{rid}/contacted` (ADMIN): 409 `not_approved` o `meetup_finalized`; repetirlo responde 200 sin cambios.
- `banned_reason` llega a un STAFF con los teléfonos reemplazados por `[hidden]`.

## Hecho: B1 a B7 (commits en la rama, sin push)

- `ddf6cc1` B1: origen del RSVP y badge "Web".
- `8f17cbf` B2 + B2': teléfono editable, `AdminOnlyValue`, contacto solo ADMIN en ficha, edición, alta y directorio. Incluye de B3' lo que comparte archivo: `GuestConflictNotice` con `canMerge` (STAFF ve `mergeAskAdmin`), `LinkMazmoDialog` muestra `mazmo_taken` con el aviso, y todas las claves i18n de fusión.
- `f850f1e` B3 + B3': pantalla `/guests/:guestId/merge` (picker, comparación, invertir), solo ADMIN; STAFF ve `merge-admin-only`. `invalidateGuestsMerged` en `queryKeys.ts`. Hook `useLeaveOnOrgSwitch` extraído de `GuestDetailPage`. Tipo `ProfileAction = GuestAction | "merge"` (el directorio no ofrece fusionar).

- `7b4215b` B4: tokens de API en la página de la org (crear, rotar con gracia, deshabilitar, borrar). El secreto vive solo en la mutación del diálogo (`gcTime: 0`). `useCopyToClipboard` pasó a `src/hooks`. Un 403 en la lista muestra `apiTokensForbidden`.
- `3836f3c` B5 + B5': pestaña Solicitudes (`MeetupTabs`, `?tab=requests` con `useMeetupTab`), filtros con conteo, Aprobadas en "Falta escribirles" y "Escritas", "Ya le escribí", solo lectura en meetup finalizado, WhatsApp en la ficha solo con teléfono. `useUrlView` pasó a `src/hooks` con opción `replace`. Módulo i18n nuevo `registrations.ts`.
- `c9aa6a2` B6 + B6': `PendingRequestsBadge` en `MeetupRow` (y por eso en Meetups recientes), aviso dentro de `FeaturedMeetup`, `useOrgMeetups(orgId, { refetchInterval })` a 60 s en el dashboard, todo solo ADMIN. El aviso dentro de `MeetupHeader` (prop `notice`) ya quedó en B5.
- `b9ffe3b` B7 + B7': etiquetas de los eventos nuevos (incluido `REGISTRATION_CONTACTED`) y `eventActorLabel` con el token como actor.

Cada tarea pasó `npm run check`, Vitest y sus CT y E2E (más los specs vecinos). `npm run build` todavía no se corrió en la rama.

Desvíos del plan, a propósito:

- En castellano se dice "invitado", no "guest", como el resto de `guests.ts`.
- `editGuestBody` recibe `instagram` y `phone` opcionales: sin ellos (STAFF) nunca manda esas claves.
- `DirectoryRow` usa su prop `isOrgAdmin` existente en vez de una nueva.
- B5: `useRegistrationRequests(orgId, meetupId)` sin `enabled`: solo la pestaña lo llama y Base UI no monta el panel cerrado. Un 409 de cualquier acción invalida como `invalidateRegistrationRejected`.
- B5: la tarjeta aprobada usa `data-cy="request-<status>-<id>"`; en un meetup finalizado tampoco ofrece WhatsApp.
- B6: el badge dice "{N} pending" / "{N} pendientes" (singular "1 pendiente") y es un `Link` a `?tab=requests`.
- El contador de la pestaña Solicitudes lo ve también un STAFF (dato, no acción); aviso y badge solo ADMIN.

## Falta: B8

1. `npm run test:run`, `npm run build`, y la corrida completa de CT y E2E (Haiku, de a una, solo fallos).
2. Un agente Opus revisa toda la rama (`git diff main...HEAD`) contra los dos planes y el Review Focus. Corregir lo real.
3. Prueba en navegador (Playwright, `npm run dev:e2e` o el modo e2e con `cy.loginAs`-equivalente): ADMIN y STAFF, 375 px y escritorio. Pestaña Solicitudes con filtros, Aprobadas, ficha con `admin-only`, dashboard con el aviso en la tarjeta, página de la org con tokens.
4. Push de `feat/registro-sin-mazmo` y PR de Velvet sin mergear. El PR dice que el backend ya está mergeado y que el texto de WhatsApp (`WHATSAPP_APPROVAL_TEMPLATE` en `src/features/meetups/lib/whatsapp.ts`) es un marcador a reemplazar antes de mergear.

## Cypress en esta máquina

No hay `cyfhs` instalado. Receta en la memoria `nixos-cypress-local` (la lista de paquetes necesita `systemd` por `libudev.so.1`). El 2026-12-11 había uno armado en `/tmp/claude-1000/s/848246367703/scratchpad/cyfhs-out` (puede no sobrevivir un reinicio). Correr siempre por los scripts npm, por ejemplo:
`cyfhs-out/bin/cyfhs -c 'VELVET_BROWSER=/etc/profiles/per-user/krapp/bin/chromium VELVET_SPEC=<specs> npm run test:ct'`. CT y E2E nunca a la vez (puerto 5200).

## Cómo pidió trabajar el usuario

- Haiku (`Agent` con `model: haiku`, de a uno, nunca en paralelo): `npm run check`, Vitest, Cypress y build, devolviendo solo fallos con archivo, línea y mensaje; búsquedas amplias; implementar B6 y B7 (pasarle la tarea original más su bloque B', y revisar el diff antes de commitear).
- Diseño, debugging, B2, B3, B4 y B5: la sesión principal.
- Al final, un solo agente Opus revisa toda la rama contra los dos planes y el Review Focus. Corregir lo real.
- Probar las pantallas en el navegador como ADMIN y como STAFF, a 375 px y en escritorio.
- Abrir el PR de Velvet y NO mergearlo. El PR avisa que el texto de WhatsApp sigue siendo un marcador.
- Leer archivos por rango.

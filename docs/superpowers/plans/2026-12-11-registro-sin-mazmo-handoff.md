# Traspaso: Velvet, Parte B del registro sin mazmo

Escrito el 2026-12-11, actualizado al cerrar B3.

## Prompt para la sesión nueva

```
Seguimos con /anotate: Parte B (Velvet) del registro sin mazmo. Leé primero
docs/superpowers/plans/2026-12-11-registro-sin-mazmo-handoff.md y seguí desde ahí.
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

## Hecho: B1, B2 y B3 (commits en la rama, sin push)

- `ddf6cc1` B1: origen del RSVP y badge "Web".
- `8f17cbf` B2 + B2': teléfono editable, `AdminOnlyValue`, contacto solo ADMIN en ficha, edición, alta y directorio. Incluye de B3' lo que comparte archivo: `GuestConflictNotice` con `canMerge` (STAFF ve `mergeAskAdmin`), `LinkMazmoDialog` muestra `mazmo_taken` con el aviso, y todas las claves i18n de fusión.
- `f850f1e` B3 + B3': pantalla `/guests/:guestId/merge` (picker, comparación, invertir), solo ADMIN; STAFF ve `merge-admin-only`. `invalidateGuestsMerged` en `queryKeys.ts`. Hook `useLeaveOnOrgSwitch` extraído de `GuestDetailPage`. Tipo `ProfileAction = GuestAction | "merge"` (el directorio no ofrece fusionar).

Cada tarea pasó `npm run check`, Vitest y sus CT y E2E (más los specs vecinos de guests).

Desvíos del plan, a propósito:

- En castellano se dice "invitado", no "guest", como el resto de `guests.ts`.
- `editGuestBody` recibe `instagram` y `phone` opcionales: sin ellos (STAFF) nunca manda esas claves.
- `DirectoryRow` usa su prop `isOrgAdmin` existente en vez de una nueva.

## Falta

B4 a B8, con los agregados B' del plan, un commit por tarea. B4 y B5 en la sesión principal; B6 y B7 con Haiku (revisar el diff). Después: revisión Opus de toda la rama, prueba en navegador (ADMIN y STAFF, 375 px y escritorio), push y PR sin mergear.

## Cypress en esta máquina

No hay `cyfhs` instalado. Receta en la memoria `nixos-cypress-local` (la lista de paquetes necesita `systemd` por `libudev.so.1`). Correr siempre por los scripts npm, por ejemplo:
`cyfhs-out/bin/cyfhs -c 'VELVET_BROWSER=/etc/profiles/per-user/krapp/bin/chromium VELVET_SPEC=<specs> npm run test:ct'`. CT y E2E nunca a la vez (puerto 5200).

## Cómo pidió trabajar el usuario

- Haiku (`Agent` con `model: haiku`, de a uno, nunca en paralelo): `npm run check`, Vitest, Cypress y build, devolviendo solo fallos con archivo, línea y mensaje; búsquedas amplias; implementar B6 y B7 (pasarle la tarea original más su bloque B', y revisar el diff antes de commitear).
- Diseño, debugging, B2, B3, B4 y B5: la sesión principal.
- Al final, un solo agente Opus revisa toda la rama contra los dos planes y el Review Focus. Corregir lo real.
- Probar las pantallas en el navegador como ADMIN y como STAFF, a 375 px y en escritorio.
- Abrir el PR de Velvet y NO mergearlo. El PR avisa que el texto de WhatsApp sigue siendo un marcador.
- Leer archivos por rango.

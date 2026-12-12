# Registro sin mazmo en Velvet: diseño de la UI y privacidad por rol

Fecha: 2026-12-11. Complementa el spec `../club-vanta-com/docs/superpowers/specs/2026-12-08-registro-sin-mazmo-design.md` (sección 6) y cambia la Parte B del plan `../club-vanta-com/docs/superpowers/plans/2026-12-10-registro-sin-mazmo.md`. Donde este documento y el plan no coinciden, manda este documento. La Parte A (backend #43) ya está en `main` y en producción.

## Intención

El staff revisa las solicitudes a medida que llegan, varios días antes del alter. Los que aprueban y escriben por WhatsApp son los ADMIN de la org. El teléfono y el Instagram son datos personales: solo los ve un ADMIN.

## Decisiones del usuario

1. **Solo un ADMIN de la org aprueba, rechaza y escribe.** Un STAFF ve las solicitudes (alias, quién lo recomendó, fecha, señales) sin teléfono y sin botones.
2. **Teléfono e Instagram solo para ADMIN, en todo Velvet.** El backend los manda en `null` a quien no es ADMIN de la org; esconderlos solo en Velvet no sirve porque el dato llegaría al navegador. SITE_ADMIN ve todo, como en el resto (`get_org_admin`, `app/core/deps.py`).
3. **Un STAFF tampoco los carga.** Los campos de teléfono e Instagram no aparecen en sus formularios (editar guest y alta de guest; el walk-in solo elige guests existentes, `WalkinDialog.tsx:18-37`, y su endpoint no tiene cuerpo). El backend rechaza esos campos en un pedido de un STAFF.
4. **Donde a un STAFF se le esconde un dato, un texto chico lo dice:** "Solo visible para admins" / "Only visible to admins". No se esconde la fila: se ve que el dato existe como concepto, no si el guest lo tiene.
5. **Historial:** la pestaña Solicitudes tiene filtros Pendientes, Aprobadas y Rechazadas (y Vencidas si hay). Nada desaparece al decidirse.
6. **"Ya le escribí", manual.** En Aprobadas, un ADMIN tiene "Escribir por WhatsApp" y "Ya le escribí". El segundo guarda quién y cuándo en el backend. Aprobadas se divide en "Falta escribirles" y "Escritas" ("Escrito por Rami, 10/12 21:30", con "Escribir de nuevo").
7. **Dónde viven:** pestaña Solicitudes dentro del meetup (como el plan), no una página propia en el menú.
8. **Aviso por meetup, dentro del elemento del meetup:** "N solicitudes pendientes · Revisar" dentro de la tarjeta del meetup en el dashboard (`FeaturedMeetup`) y en el detalle del meetup; en las filas de la lista de meetups y de "Meetups recientes", un badge "N pendientes". Todos llevan a `/meetups/<id>?tab=requests`. Ningún aviso suelto, separado del meetup.
9. **El aviso y el badge solo para ADMIN** (un STAFF no puede hacer nada con ellos). El STAFF igual tiene la pestaña para mirar.
10. **El dashboard se refresca solo cada minuto** (`refetchInterval` en la consulta de meetups), para que el número no quede viejo.
11. **Fusión solo para ADMIN:** decidir si dos guests son la misma persona pide comparar teléfonos.
12. **Fuera de esta PR, pendiente:** notificaciones push de solicitudes nuevas (service worker en Velvet, claves y suscripciones en el backend). Y, a futuro, roles y permisos configurables por org al estilo Discord; por eso el backend decide "quién ve datos de contacto" en una sola función.

## Enfoques considerados (privacidad)

- **A, elegido: el backend manda `phone` e `instagram_username` en `null` a quien no es ADMIN**, en las mismas respuestas de hoy. Una sola función decide (`can_see_contact(user, org_id)`), y un test recorre todos los endpoints que devuelven guests o solicitudes como STAFF y falla si aparece un teléfono o un Instagram.
- **B: endpoint aparte de contacto, solo ADMIN.** Descartado: el directorio filtra y ordena por Instagram en la lista (`guestDirectoryView.ts:10-15,61-62,94`; la búsqueda no lo usa), así que haría falta un endpoint de lista aparte o cientos de requests.
- **Esconder solo en Velvet:** descartado, el dato igual llega al navegador.

## Backend: PR nuevo, antes de Velvet

Rama `feat/contacto-solo-admins` en `alter-tracker-backend`, desde `main`. Se despliega antes que Velvet.

- **`can_see_contact(user, org_id, session) -> bool`:** verdadero para SITE_ADMIN y ADMIN de la org. Ya existe como `_is_org_admin` (`app/routers/events.py:200-208`): se mueve a `app/core/deps.py` con ese nombre, y events lo reutiliza.
- **Redacción en un solo lugar:** toda respuesta que lleva un guest o una solicitud pasa por un helper que pone `phone` e `instagram_username` en `null` si `can_see_contact` es falso. Hay tres caminos de serialización y el helper cubre los tres: endpoints que devuelven el ORM `Guest` y dejan que `response_model` lo serialice, `model_validate`, y los armados a mano (`_meetup_guest_public`, `meetups.py:214-229`; `_to_banned_guest_public`, `organizations.py:651-662`). **Nunca** se pone `null` sobre el objeto ORM: un autoflush o un commit posterior lo escribiría en la base. Se redacta sobre el modelo Pydantic.
- **Endpoints que cubre** (todos los que STAFF puede llamar, más los de ADMIN por defensa): ficha y lista de guests, directorio, `POST /guests/mazmo`, `POST /guests/manual`, `GET /guests/by-mazmo-handle/{h}`, `PATCH /guests/{id}`, link y unlink de mazmo, listas de guests del meetup, `add-walkin`, check-in (`CheckInResponse.guest`), deshacer check-in, tipo de guest, pago y deshacer pago, unban, `GET .../guests/banned` (`BannedGuestPublic` no hereda de `GuestPublic` y tiene `instagram_username`, `schemas/guests.py:255-275`), fusión, y las solicitudes.
- **`RegistrationRequestOut.phone` pasa a `str | None`** (hoy `str`, `schemas/registrations.py:54`). Cambia el contrato y la factory del plan.
- **Teléfono en el log de eventos:** el `reason` de `GUEST_PHONE_CHANGED` y `GUESTS_MERGED` lleva el número enmascarado (`+549******5555`, `guests.py:769,831`), y los endpoints de eventos de guest, meetup y staff son `get_org_member`. Los últimos cuatro dígitos también son dato de contacto: para quien no es ADMIN, esos `reason` se devuelven con el número reemplazado por `[hidden]` ("Phone set to [hidden]", y lo mismo en el resumen de fusión). El test de recorrido incluye los endpoints de eventos.
- **Escritura, sin romper el Velvet que está en producción** (el backend se despliega primero, y `AddGuestDialog.tsx:27` hoy manda `instagram_username: null` cuando está vacío): un STAFF recibe 403 `{"detail": "contact_admin_only"}` si en un alta (`POST /guests/mazmo`, `POST /guests/manual`) manda un `instagram_username` no nulo, o si en el PATCH manda la clave `phone` o `instagram_username` (en el PATCH, `null` borra, así que la clave sola ya es escribir). `editGuestBody` ya omite las claves sin cambios (`editGuestBody.ts:24-27`).
- **Solicitudes:** aprobar, rechazar y "ya le escribí" pasan a `get_org_admin`. Listar sigue con `get_org_member`, con el teléfono redactado.
- **Fusión:** `POST .../guests/{keep_id}/merge` pasa a `get_org_admin`.
- **El 409 de link-mazmo (`mazmo_taken`)** sigue igual para todos: trae un `guest_id`, no datos de contacto.
- **"Ya le escribí":** columnas `contacted_at` y `contacted_by_id` en `registration_requests` (migración). `POST .../registration-requests/{rid}/contacted` (ADMIN) las fija con el usuario actual; solo para solicitudes `approved` (si no, 409 `not_approved`) de un meetup sin finalizar (si no, 409 `meetup_finalized`, como `_raise_if_finalized`, `meetups.py:169`); repetirlo no cambia nada (queda el primer contacto) y responde 200. Evento `REGISTRATION_CONTACTED`, sin teléfono en `reason`.
- **Nombres en la respuesta:** `RegistrationRequestOut` suma `decided_by: {id, username} | null` y `contacted_by: {id, username} | null`, y `contacted_at`. Velvet muestra "Aprobó Rami" y "Escrito por Rami" sin pedir la lista de miembros, que un STAFF no puede leer (`GET .../members` es `get_org_admin`, `organizations.py:224-233`).
- **Tests:** el recorrido de redacción como STAFF y como ADMIN, incluidos los eventos; un alta de STAFF con `instagram_username: null` sigue funcionando; 403 de escritura; 403 de aprobar, rechazar, contacted y merge como STAFF; contacted sobre pendiente da 409; otra org da 404.
- `openapi.json` regenerado y Traps del `CLAUDE.md` si algo cuesta tiempo.

## Velvet: cambios sobre la Parte B del plan

Las tareas B1 a B8 siguen, con estos cambios:

- **B1 (tipos):** `npm run generate:api` después de mergear el PR del backend nuevo.
- **B2 (teléfono):** el campo de teléfono, y también el de Instagram que ya existe, se muestran solo a ADMIN (`useIsOrgAdmin`, que ya cubre SITE_ADMIN, `OrgContext.tsx:104-108`), en `EditGuestDialog` y `AddGuestDialog`. Un STAFF manda el alta sin la clave `instagram_username`. `ProfileIds` y la ficha muestran "Solo visible para admins" en Teléfono e Instagram para un STAFF. Un componente compartido (`AdminOnlyValue` o similar) para ese texto, usado en todos lados. En el directorio, para un STAFF: la celda de Instagram de `DirectoryRow` muestra el mismo texto, y se esconden el filtro y el orden por Instagram (`DirectoryToolbar.tsx:77-79`, `guestDirectoryView.ts`, `directoryLabels.ts`). La lista de vanteados (`BannedGuestPublic`) igual.
- **Eventos:** sin cambios en Velvet; el backend ya manda el `reason` sin número a un STAFF.
- **B3 (fusión):** "Fusionar con otro guest" y la ruta `/guests/:guestId/merge` solo para ADMIN (un STAFF que entra por URL ve un aviso de que es solo para admins). En `LinkMazmoDialog`, el aviso de `mazmo_taken` ofrece "Comparar y fusionar" a un ADMIN; a un STAFF le dice "Un admin puede fusionarlos". La ruta no usa el nivel `orgAdmin` de `access.ts` (que niega la ruta): la página misma muestra el aviso.
- **B5 (solicitudes):**
  - La pestaña Solicitudes se ve siempre, también en un meetup finalizado (al finalizar, las pendientes vencen y `pending_requests_count` queda en 0, así que no hay cómo saber de antemano si tiene historial; la pestaña muestra un vacío si no hay). En un meetup finalizado es solo lectura: sin Aprobar, Rechazar ni "Ya le escribí". Se pide `GET .../registration-requests` sin `status` (son pocas por alter) solo con la pestaña abierta; los filtros y sus conteos salen de esa respuesta.
  - Filtros: Pendientes (default), Aprobadas, Rechazadas, Vencidas (solo si hay).
  - ADMIN: Aprobar y Rechazar en las pendientes; en Aprobadas, grupos "Falta escribirles" y "Escritas", con "Escribir por WhatsApp", "Ya le escribí" y, en las escritas, "Escrito por <usuario>, <fecha>" y "Escribir de nuevo" (solo abre WhatsApp, no vuelve a marcar).
  - STAFF: sin botones, teléfono como "Solo visible para admins", y una línea "Un admin aprueba o rechaza".
  - Se descarta la decisión 6 del plan (aprobadas en estado local de la pestaña): ahora salen del backend.
  - `GuestProfileSheet` muestra el botón de WhatsApp solo si llega un teléfono (es decir, a un ADMIN).
- **B6 (aviso y badge):** el aviso "N solicitudes pendientes · Revisar" va dentro de la tarjeta de `FeaturedMeetup` y dentro del encabezado del meetup; `PendingRequestsBadge` ("N pendientes") en `MeetupRow`, que también usa `RecentMeetups` (`RecentMeetups.tsx:67`): un solo cambio. Solo para ADMIN. `useOrgMeetups` (compartido con `MeetupsPage`, `EventsPage` y `useStatsFilters`) recibe una opción `refetchInterval`, y solo el dashboard pasa 60 segundos.
- **B7 (eventos):** suma `REGISTRATION_CONTACTED` ("Contacted on WhatsApp" / "Contactado por WhatsApp").
- **B8:** igual, más la revisión visual de las vistas de STAFF y ADMIN.

## Mockups

Las vistas acordadas (teléfono, tema oscuro): pestaña Solicitudes con filtros y tarjetas; Aprobadas con "Falta escribirles" y "Escritas"; Solicitudes vista por un STAFF; ficha y edición de un STAFF con "Solo visible para admins"; dashboard con el aviso dentro de la tarjeta del próximo alter y el badge en "Meetups recientes".

## Lo que queda al builder

- El mecanismo de redacción en el backend, siempre que pase todo por una función y el test de recorrido lo cubra.
- Nombres de componentes y claves i18n nuevas, siguiendo el `CLAUDE.md` de cada repo (en y es).

## Decisiones tomadas por Claude (corregibles)

- Los `reason` de eventos con teléfono enmascarado se redactan para quien no es ADMIN (los últimos 4 dígitos también son dato de contacto).
- Pestaña Solicitudes visible siempre, solo lectura en un meetup finalizado; "Ya le escribí" da 409 en un meetup finalizado.
- "Escribir de nuevo" solo abre WhatsApp; "Escrito por" muestra el primer contacto.
- El 403 de escritura mira valores no nulos en las altas y claves presentes en el PATCH, para no romper el Velvet en producción entre los dos deploys.
- Un STAFF en la puerta no escribe por WhatsApp: el botón de la ficha solo aparece con teléfono, o sea a un ADMIN (decisión 1 del usuario).

## Preguntas abiertas que no bloquean

- Texto del mensaje de WhatsApp (pregunta abierta 2 del spec): sigue siendo un marcador y hay que reemplazarlo antes de mergear Velvet.

// API token permissions, templates and restrictions (organization page: the
// create and edit dialog and the token list). The catalog itself comes from
// the backend; only its human text lives here.
// Every key needs an English and a Spanish string; `es` is typed against `en`
// so a missing translation fails the typecheck.

export const en = {
  // Resource groups
  tokenGroupMeetups: "Meetups and door",
  tokenGroupGuests: "Guests",
  tokenGroupRegistrations: "Sign-up requests",
  tokenGroupData: "Data",
  tokenGroupOrganization: "Organization",

  // Resources
  tokenResOrganization: "Organization",
  tokenResOrganizationHint: "Read: its name and settings.",
  tokenResMeetups: "Meetups",
  tokenResMeetupsHint:
    "Read: list meetups and their figures. Edit: import, finalize and reopen, payment requirement and location.",
  tokenResRsvps: "Guest list",
  tokenResRsvpsHint:
    "Read: each meetup's guest list. Edit: check in, undo a check-in and add walk-ins.",
  tokenResPayments: "Payments",
  tokenResPaymentsHint:
    "Edit: record and undo payments and change the guest type. Needs the guest list.",
  tokenResGuests: "Guests",
  tokenResGuestsHint:
    "Read: list, search and see guests. Edit: add and edit guests, link and unlink Mazmo.",
  tokenResMerges: "Merges",
  tokenResMergesHint:
    "Edit: merge two guests. Needs editing guests and contact details.",
  tokenResContact: "Contact details",
  tokenResContactHint:
    "Read: see phone, Instagram and Telegram. Edit: write them. The token must expire.",
  tokenResBans: "Vants",
  tokenResBansHint: "Read: the vanted list. Edit: vant and unvant.",
  tokenResRegistrations: "Sign-up requests",
  tokenResRegistrationsHint:
    "Read: each meetup's requests. Edit: approve, reject and mark as contacted, which writes contact details.",
  tokenResEvents: "Audit log",
  tokenResEventsHint: "Read: every event of the organization.",
  tokenResStats: "Statistics",
  tokenResStatsHint: "Read: every statistics tab.",
  tokenResWeather: "Weather",
  tokenResWeatherHint: "Read: a meetup's forecast. Edit: refresh it.",
  tokenResSync: "Mazmo sync",
  tokenResSyncHint: "Edit: bring a meetup's RSVPs from Mazmo.",
  tokenResMembers: "Members",
  tokenResMembersHint: "Read: the members and their roles.",

  // Levels
  tokenLevelNone: "No access",
  tokenLevelRead: "Read",
  tokenLevelEdit: "Edit",
  tokenCannotGrant: "You cannot grant this.",
  tokenCreateFromSite: "Create from the website",
  tokenCreateFromSiteHint:
    "Only the website's sign-up form. It cannot be combined with other permissions.",
  tokenAlsoOn: "Also turned on {0}, which this needs.",
  tokenAlsoOff: "Also turned off {0}, which needed this.",
  tokenExclusiveOff:
    "Turned off {0}: the website form's permission cannot be combined with others.",

  // Permissions, as chips and in the summary
  tokenPermOrganizationRead: "Organization: read",
  tokenPermMeetupsRead: "Meetups: read",
  tokenPermMeetupsEdit: "Meetups: edit",
  tokenPermRsvpsRead: "Guest list: read",
  tokenPermRsvpsEdit: "Guest list: edit",
  tokenPermPaymentsEdit: "Payments: edit",
  tokenPermGuestsRead: "Guests: read",
  tokenPermGuestsEdit: "Guests: edit",
  tokenPermMergesEdit: "Merges: edit",
  tokenPermContactRead: "Contact details: read",
  tokenPermContactEdit: "Contact details: edit",
  tokenPermBansRead: "Vants: read",
  tokenPermBansEdit: "Vants: edit",
  tokenPermRegistrationsRead: "Sign-up requests: read",
  tokenPermRegistrationsEdit: "Sign-up requests: edit",
  tokenPermRegistrationsCreate: "Create sign-up requests",
  tokenPermEventsRead: "Audit log: read",
  tokenPermStatsRead: "Statistics: read",
  tokenPermWeatherRead: "Weather: read",
  tokenPermWeatherEdit: "Weather: edit",
  tokenPermSyncEdit: "Mazmo sync: edit",
  tokenPermMembersRead: "Members: read",
  tokenPermMore: "+{0}",

  // Templates
  tokenTplWebsite: "Website sign-up form",
  tokenTplWebsiteHint: "The site's form sends sign-up requests.",
  tokenTplDoor: "Door app",
  tokenTplDoorHint: "Check guests in from another app.",
  tokenTplCashier: "Cashier",
  tokenTplCashierHint: "Record payments at the door.",
  tokenTplReadOnly: "Read only",
  tokenTplReadOnlyHint:
    "A dashboard or an export. No contact details and no members.",
  tokenTplAnalytics: "Analytics",
  tokenTplAnalyticsHint: "Statistics, meetups and weather for BI.",
  tokenTplAudit: "Audit export",
  tokenTplAuditHint: "Take the audit log somewhere else.",
  tokenTplSync: "Mazmo sync job",
  tokenTplSyncHint: "A scheduled job that syncs meetups.",
  tokenTplRegistrationsBot: "Sign-up review bot",
  tokenTplRegistrationsBotHint: "A bot that approves or rejects requests.",
  tokenTplFromScratch: "Start from scratch",
  tokenTplFromScratchHint: "Pick every permission yourself.",
  tokenTplExpiresSuggestion: "Suggested: expire in {0} days. It is filled in.",
  tokenTplFixedIpSuggestion: "Suggested: allow only the job's fixed IP.",

  // Steps
  tokenStepOf: "Step {0} of {1}",
  tokenStepStart: "Starting point",
  tokenStepPermissions: "Permissions",
  tokenStepRestrictions: "Restrictions",
  tokenStepSummary: "Summary",
  editApiTokenTitle: "Edit {0}",
  tokenNext: "Next",
  tokenBack: "Back",
  tokenCreate: "Create token",
  tokenSave: "Save",
  tokenSaving: "Saving…",
  failedLoadTokenCatalog: "Failed to load the permissions",
  tokenNoPermissions: "Pick at least one permission.",
  tokenNotGrantable: "Remove the permissions you cannot grant.",
  tokenNameRequired: "Give the token a name.",
  tokenNoChanges: "Nothing changed.",
  tokenDiscardTitle: "Discard this token's changes?",

  // Restrictions
  tokenIpAllow: "Allow from",
  tokenIpAllowHint: "Empty: any IP address.",
  tokenIpBlock: "Block from",
  tokenIpBlockHint: "Refused even when allowed above.",
  tokenIpPlaceholder: "203.0.113.7 or 10.0.0.0/8",
  tokenIpAdd: "Add",
  tokenIpRemove: "Remove {0}",
  tokenIpInvalid: "Not an IP address or range.",
  tokenIpHostBits: "That range has host bits. Did you mean {0}?",
  tokenIpMapped: "Write the IPv4 range instead: {0}.",
  tokenIpDuplicate: "{0} is already in the list.",
  tokenIpFull: "At most {0} entries.",
  tokenIpWorkerNote:
    "A Cloudflare Worker has no IP of its own: from another zone every Worker shares one address, so allowing it would let any Worker in.",
  tokenValidFrom: "Valid from (optional)",
  tokenExpires: "Expires (optional)",
  tokenDate: "Date",
  tokenTime: "Time (optional)",
  tokenTimeZone: "Time zone: {0}",
  tokenNoTimeFrom: "Without a time, from the start of the day.",
  tokenNoTimeUntil: "Without a time, until the end of the day.",
  tokenExpiresPast: "The expiry must be in the future.",
  tokenContactExpiry:
    "A token with contact details must expire within {0} days.",
  tokenWindowReversed: "Valid from must be before the expiry.",

  // Summary
  tokenSummaryName: "Name",
  tokenSummaryPermissions: "Permissions",
  tokenSummaryRestrictions: "Restrictions",
  tokenIncludedByEdit: "included by Edit",
  tokenAnyIp: "Any IP address",
  tokenNoValidFrom: "No start date",
  tokenValidFromValue: "Valid from {0}",
  tokenExpiresValue: "Expires {0}",
  tokenNeverExpires: "Never expires",
  tokenWarnContact:
    "This token can see the phone numbers and Instagram of every guest.",
  tokenWarnNoExpiry: "This token never expires.",
  tokenWarnEditNoIp:
    "This token can change data from any IP address. Consider allowing only yours.",
  tokenWarnLosesCreate:
    "The website form's permission is removed: the site's form stops working with this token.",

  // List
  tokenIpRangesOne: "IP: 1 range",
  tokenIpRangesMany: "IP: {0} ranges",
  apiTokenPending: "Not valid yet",
  editApiToken: "Edit",
};

export const es: Record<keyof typeof en, string> = {
  // Resource groups
  tokenGroupMeetups: "Meetups y puerta",
  tokenGroupGuests: "Invitados",
  tokenGroupRegistrations: "Solicitudes",
  tokenGroupData: "Datos",
  tokenGroupOrganization: "Organización",

  // Resources
  tokenResOrganization: "Organización",
  tokenResOrganizationHint: "Leer: su nombre y su configuración.",
  tokenResMeetups: "Meetups",
  tokenResMeetupsHint:
    "Leer: listar meetups y sus números. Editar: importar, finalizar y reabrir, cobro y ubicación.",
  tokenResRsvps: "Lista de invitados",
  tokenResRsvpsHint:
    "Leer: la lista de cada meetup. Editar: marcar llegadas, deshacer un check-in y sumar walk-ins.",
  tokenResPayments: "Cobros",
  tokenResPaymentsHint:
    "Editar: registrar y deshacer cobros y cambiar el tipo de invitado. Necesita la lista de invitados.",
  tokenResGuests: "Invitados",
  tokenResGuestsHint:
    "Leer: listar, buscar y ver invitados. Editar: sumar y editar invitados, vincular y desvincular Mazmo.",
  tokenResMerges: "Fusiones",
  tokenResMergesHint:
    "Editar: fusionar dos invitados. Necesita editar invitados y datos de contacto.",
  tokenResContact: "Datos de contacto",
  tokenResContactHint:
    "Leer: ver teléfono, Instagram y Telegram. Editar: escribirlos. El token tiene que vencer.",
  tokenResBans: "Vants",
  tokenResBansHint: "Leer: la lista de vantados. Editar: vantar y desvantar.",
  tokenResRegistrations: "Solicitudes",
  tokenResRegistrationsHint:
    "Leer: las solicitudes de cada meetup. Editar: aprobar, rechazar y marcar como contactada, lo que escribe datos de contacto.",
  tokenResEvents: "Auditoría",
  tokenResEventsHint: "Leer: todos los eventos de la organización.",
  tokenResStats: "Estadísticas",
  tokenResStatsHint: "Leer: todas las pestañas de estadísticas.",
  tokenResWeather: "Clima",
  tokenResWeatherHint:
    "Leer: el pronóstico de un meetup. Editar: actualizarlo.",
  tokenResSync: "Sincronización con Mazmo",
  tokenResSyncHint: "Editar: traer los RSVPs de un meetup desde Mazmo.",
  tokenResMembers: "Miembros",
  tokenResMembersHint: "Leer: los miembros y sus roles.",

  // Levels
  tokenLevelNone: "Sin acceso",
  tokenLevelRead: "Leer",
  tokenLevelEdit: "Editar",
  tokenCannotGrant: "No lo podés dar.",
  tokenCreateFromSite: "Crear desde el sitio",
  tokenCreateFromSiteHint:
    "Solo el formulario de registro del sitio. No se puede combinar con otros permisos.",
  tokenAlsoOn: "También se prendió lo que esto necesita: {0}.",
  tokenAlsoOff: "También se apagó lo que necesitaba esto: {0}.",
  tokenExclusiveOff:
    "Se apagó lo que no se combina con el permiso del formulario del sitio: {0}.",

  // Permissions, as chips and in the summary
  tokenPermOrganizationRead: "Organización: leer",
  tokenPermMeetupsRead: "Meetups: leer",
  tokenPermMeetupsEdit: "Meetups: editar",
  tokenPermRsvpsRead: "Lista de invitados: leer",
  tokenPermRsvpsEdit: "Lista de invitados: editar",
  tokenPermPaymentsEdit: "Cobros: editar",
  tokenPermGuestsRead: "Invitados: leer",
  tokenPermGuestsEdit: "Invitados: editar",
  tokenPermMergesEdit: "Fusiones: editar",
  tokenPermContactRead: "Datos de contacto: leer",
  tokenPermContactEdit: "Datos de contacto: editar",
  tokenPermBansRead: "Vants: leer",
  tokenPermBansEdit: "Vants: editar",
  tokenPermRegistrationsRead: "Solicitudes: leer",
  tokenPermRegistrationsEdit: "Solicitudes: editar",
  tokenPermRegistrationsCreate: "Crear solicitudes de registro",
  tokenPermEventsRead: "Auditoría: leer",
  tokenPermStatsRead: "Estadísticas: leer",
  tokenPermWeatherRead: "Clima: leer",
  tokenPermWeatherEdit: "Clima: editar",
  tokenPermSyncEdit: "Sincronización con Mazmo: editar",
  tokenPermMembersRead: "Miembros: leer",
  tokenPermMore: "+{0}",

  // Templates
  tokenTplWebsite: "Formulario del sitio",
  tokenTplWebsiteHint: "El formulario del sitio manda solicitudes de registro.",
  tokenTplDoor: "App de puerta",
  tokenTplDoorHint: "Marcar llegadas desde otra app.",
  tokenTplCashier: "Caja",
  tokenTplCashierHint: "Registrar cobros en la puerta.",
  tokenTplReadOnly: "Solo lectura",
  tokenTplReadOnlyHint:
    "Un tablero o una exportación. Sin datos de contacto ni miembros.",
  tokenTplAnalytics: "Análisis",
  tokenTplAnalyticsHint: "Estadísticas, meetups y clima para BI.",
  tokenTplAudit: "Exportar la auditoría",
  tokenTplAuditHint: "Llevar la auditoría a otro lado.",
  tokenTplSync: "Sincronización programada",
  tokenTplSyncHint: "Una tarea programada que sincroniza meetups con Mazmo.",
  tokenTplRegistrationsBot: "Bot de solicitudes",
  tokenTplRegistrationsBotHint: "Un bot que aprueba o rechaza solicitudes.",
  tokenTplFromScratch: "Empezar de cero",
  tokenTplFromScratchHint: "Elegís cada permiso.",
  tokenTplExpiresSuggestion:
    "Sugerido: que venza en {0} días. Ya está completado.",
  tokenTplFixedIpSuggestion: "Sugerido: permitir solo la IP fija de la tarea.",

  // Steps
  tokenStepOf: "Paso {0} de {1}",
  tokenStepStart: "Punto de partida",
  tokenStepPermissions: "Permisos",
  tokenStepRestrictions: "Restricciones",
  tokenStepSummary: "Resumen",
  editApiTokenTitle: "Editar {0}",
  tokenNext: "Siguiente",
  tokenBack: "Volver",
  tokenCreate: "Crear token",
  tokenSave: "Guardar",
  tokenSaving: "Guardando…",
  failedLoadTokenCatalog: "Error al cargar los permisos",
  tokenNoPermissions: "Elegí al menos un permiso.",
  tokenNotGrantable: "Sacá los permisos que no podés dar.",
  tokenNameRequired: "Ponele un nombre al token.",
  tokenNoChanges: "No cambió nada.",
  tokenDiscardTitle: "¿Descartar los cambios de este token?",

  // Restrictions
  tokenIpAllow: "Permitir desde",
  tokenIpAllowHint: "Vacío: cualquier IP.",
  tokenIpBlock: "Bloquear desde",
  tokenIpBlockHint: "Se rechaza aunque esté permitida arriba.",
  tokenIpPlaceholder: "203.0.113.7 o 10.0.0.0/8",
  tokenIpAdd: "Agregar",
  tokenIpRemove: "Quitar {0}",
  tokenIpInvalid: "No es una IP ni un rango.",
  tokenIpHostBits: "Ese rango tiene bits de host. ¿Quisiste decir {0}?",
  tokenIpMapped: "Escribí el rango IPv4: {0}.",
  tokenIpDuplicate: "{0} ya está en la lista.",
  tokenIpFull: "Como mucho {0} entradas.",
  tokenIpWorkerNote:
    "Un Worker de Cloudflare no tiene IP propia: desde otra zona todos los Workers comparten una dirección, así que permitirla dejaría pasar a cualquier Worker.",
  tokenValidFrom: "Válido desde (opcional)",
  tokenExpires: "Vence (opcional)",
  tokenDate: "Fecha",
  tokenTime: "Hora (opcional)",
  tokenTimeZone: "Zona horaria: {0}",
  tokenNoTimeFrom: "Sin hora, desde el inicio del día.",
  tokenNoTimeUntil: "Sin hora, hasta el final del día.",
  tokenExpiresPast: "El vencimiento tiene que ser en el futuro.",
  tokenContactExpiry:
    "Un token con datos de contacto tiene que vencer en {0} días o menos.",
  tokenWindowReversed: "Válido desde tiene que ser antes del vencimiento.",

  // Summary
  tokenSummaryName: "Nombre",
  tokenSummaryPermissions: "Permisos",
  tokenSummaryRestrictions: "Restricciones",
  tokenIncludedByEdit: "incluido por Editar",
  tokenAnyIp: "Cualquier IP",
  tokenNoValidFrom: "Sin fecha de inicio",
  tokenValidFromValue: "Válido desde el {0}",
  tokenExpiresValue: "Vence el {0}",
  tokenNeverExpires: "No vence",
  tokenWarnContact:
    "Este token puede ver teléfonos e Instagram de todos los invitados.",
  tokenWarnNoExpiry: "Este token no vence.",
  tokenWarnEditNoIp:
    "Este token puede cambiar datos desde cualquier IP. Pensá en permitir solo la tuya.",
  tokenWarnLosesCreate:
    "Se saca el permiso del formulario del sitio: el formulario deja de andar con este token.",

  // List
  tokenIpRangesOne: "IP: 1 rango",
  tokenIpRangesMany: "IP: {0} rangos",
  apiTokenPending: "Todavía no vale",
  editApiToken: "Editar",
};

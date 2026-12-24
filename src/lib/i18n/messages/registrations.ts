// Sign-up requests from the site, reviewed inside a meetup.
// Every key needs an English and a Spanish string; `es` is typed against `en`
// so a missing translation fails the typecheck.

export const en = {
  // Meetup tabs and the pending notice
  meetupTabGuests: "Guests",
  meetupTabRequests: "Requests",
  pendingRequestsOne: "1 pending request",
  pendingRequestsMany: "{0} pending requests",
  reviewRequests: "Review",
  pendingBadgeOne: "1 pending",
  pendingBadge: "{0} pending",
  pendingBadgeSuffix: " (sign-up requests)",

  // The requests tab
  requestFilterPending: "Pending",
  requestFilterApproved: "Approved",
  requestFilterRejected: "Rejected",
  requestFilterExpired: "Expired",
  requestFilters: "Show requests",
  requestsNone: "No sign-up requests for this meetup yet.",
  requestsFilterEmpty: "No requests in this list.",
  failedLoadRequests: "Failed to load the sign-up requests",
  requestsReadOnly: "The meetup is finalized: its requests are read only.",
  requestAdminDecides:
    "Someone with permission to review requests approves or rejects.",
  requestsToContact: "Not written to yet",
  requestsContacted: "Written to",

  // One request
  requestReferredBy: "Referred by {0}",
  requestPhone: "Phone",
  requestTelegram: "Telegram",
  approveRequest: "Approve",
  approvingRequest: "Approving…",
  rejectRequest: "Reject",
  rejectingRequest: "Rejecting…",
  requestRejectConfirm: "Reject {0}'s request? They won't be notified.",
  requestBannedHint: "Lift the ban before approving.",
  approvedBy: "Approved by {0}",
  rejectedBy: "Rejected by {0}",
  markContacted: "I wrote to them",
  markingContacted: "Saving…",
  contactedBy: "{0} wrote to them, {1}",
  writeOnWhatsApp: "Write on WhatsApp",
  writeAgainOnWhatsApp: "Write again on WhatsApp",
  writeOnTelegram: "Write on Telegram",
  writeAgainOnTelegram: "Write again on Telegram",
  opensInNewTab: "(opens in a new tab)",

  // What staff should know about the phone
  signalKnownGuest: "Known guest",
  signalBanned: "Vanted",
  signalRsvped: "Already on the list",
  signalAskedOnce: "Asked once before",
  signalAskedMany: "Asked {0} times before",
  signalRejectedOne: "1 rejected",
  signalRejectedMany: "{0} rejected",
  signalTelegramOwner: "This Telegram belongs to another guest: {0}",

  // Approving replaces a saved Telegram
  telegramConflictTitle: "Replace the saved Telegram?",
  telegramConflictBody:
    "{0} says their Telegram is @{1}, but we have @{2} saved. If you continue, it is replaced with @{1}.",
  telegramConflictContinue: "Continue",

  // Errors
  requestAlreadyDecided: "Someone else already decided this request.",
  requestNotApproved: "This request is no longer approved.",
  requestMeetupFinalized:
    "The meetup is finalized: its requests can no longer change.",
  requestGuestBanned:
    "This phone belongs to a vanted guest. Lift the ban before approving.",
  failedApproveRequest: "Failed to approve the request",
  failedRejectRequest: "Failed to reject the request",
  failedMarkContacted: "Failed to save that you wrote to them",
};

export const es: Record<keyof typeof en, string> = {
  // Meetup tabs and the pending notice
  meetupTabGuests: "Invitados",
  meetupTabRequests: "Solicitudes",
  pendingRequestsOne: "1 solicitud pendiente",
  pendingRequestsMany: "{0} solicitudes pendientes",
  reviewRequests: "Revisar",
  pendingBadgeOne: "1 pendiente",
  pendingBadge: "{0} pendientes",
  pendingBadgeSuffix: " (solicitudes)",

  // The requests tab
  requestFilterPending: "Pendientes",
  requestFilterApproved: "Aprobadas",
  requestFilterRejected: "Rechazadas",
  requestFilterExpired: "Vencidas",
  requestFilters: "Mostrar solicitudes",
  requestsNone: "Todavía no hay solicitudes para este evento.",
  requestsFilterEmpty: "No hay solicitudes en esta lista.",
  failedLoadRequests: "Error al cargar las solicitudes",
  requestsReadOnly:
    "El evento está finalizado: sus solicitudes son solo de lectura.",
  requestAdminDecides:
    "Quien tiene permiso para revisar solicitudes aprueba o rechaza.",
  requestsToContact: "Falta escribirles",
  requestsContacted: "Escritas",

  // One request
  requestReferredBy: "Recomendado por {0}",
  requestPhone: "Teléfono",
  requestTelegram: "Telegram",
  approveRequest: "Aprobar",
  approvingRequest: "Aprobando…",
  rejectRequest: "Rechazar",
  rejectingRequest: "Rechazando…",
  requestRejectConfirm: "¿Rechazar la solicitud de {0}? No se le avisa.",
  requestBannedHint: "Levantá el vanteo antes de aprobar.",
  approvedBy: "Aprobó {0}",
  rejectedBy: "Rechazó {0}",
  markContacted: "Ya le escribí",
  markingContacted: "Guardando…",
  contactedBy: "Le escribió {0}, {1}",
  writeOnWhatsApp: "Escribir por WhatsApp",
  writeAgainOnWhatsApp: "Escribir de nuevo por WhatsApp",
  writeOnTelegram: "Escribir por Telegram",
  writeAgainOnTelegram: "Escribir de nuevo por Telegram",
  opensInNewTab: "(se abre en otra pestaña)",

  // What staff should know about the phone
  signalKnownGuest: "Invitado conocido",
  signalBanned: "Vanteado",
  signalRsvped: "Ya está en la lista",
  signalAskedOnce: "Pidió una vez antes",
  signalAskedMany: "Pidió {0} veces antes",
  signalRejectedOne: "1 rechazada",
  signalRejectedMany: "{0} rechazadas",
  signalTelegramOwner: "Este Telegram es de otro invitado: {0}",

  // Approving replaces a saved Telegram
  telegramConflictTitle: "¿Reemplazar el Telegram guardado?",
  telegramConflictBody:
    "{0} dice que su Telegram es @{1}, pero tenemos guardado @{2}. Si seguís, se reemplaza por @{1}.",
  telegramConflictContinue: "Continuar",

  // Errors
  requestAlreadyDecided: "Alguien más ya decidió esta solicitud.",
  requestNotApproved: "Esta solicitud ya no está aprobada.",
  requestMeetupFinalized:
    "El evento está finalizado: sus solicitudes ya no cambian.",
  requestGuestBanned:
    "Este teléfono es de un invitado vanteado. Levantá el vanteo antes de aprobar.",
  failedApproveRequest: "Error al aprobar la solicitud",
  failedRejectRequest: "Error al rechazar la solicitud",
  failedMarkContacted: "Error al guardar que le escribiste",
};

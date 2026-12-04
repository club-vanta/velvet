// Stats drill-down: one group of people opened in detail under a chart, and
// the faces of the period view of Fidelidad.
// Every key needs an English and a Spanish string; `es` is typed against `en`
// so a missing translation fails the typecheck.

export const en = {
  // Picker and panel
  statsSegmentPick: "See a group in detail",
  statsSegmentPickHint: "Tap a bar or a group to see everything about it.",
  statsSegmentTitle: "In detail: {0}",
  statsSegmentClose: "Close the detail",
  statsSegmentEveryone: "Everyone: {0}",
  statsSegmentEmpty: "Nobody in this group with these filters.",
  statsSegmentNoteRsvp:
    "People who did this at least once. Their numbers count every sign-up of theirs in these filters.",
  statsSegmentNoteVisits:
    "Times each person came in these filters. Their numbers count every sign-up of theirs.",
  // Headline cards
  statsSegmentPeople: "People",
  statsSegmentPeopleShare: "{0} of everyone who came",
  statsSegmentAttended: "Attendances",
  statsSegmentAvgVisits: "Visits per person",
  statsSegmentNoShow: "Did not come",
  statsSegmentFirstTimers: "First time",
  statsSegmentCameBack: "Came back after their first time",
  statsSegmentMedianAge: "Typical age",
  statsSegmentArrival: "Typical arrival",
  statsSegmentLead: "Typical sign-up",
  statsSegmentAtStart: "At the start",
  statsSegmentAfterStartShort: "after the start",
  statsSegmentBeforeStartShort: "before the start",
  statsSegmentLeadDays: "{0} days ahead",
  statsSegmentLeadOneDay: "1 day ahead",
  statsSegmentLeadSameDay: "Same day",
  // Splits
  statsSegmentByGender: "By gender",
  statsSegmentByAge: "By age",
  statsSegmentByVisits: "How often they come",
  statsSegmentByLead: "How early they sign up",
  statsSegmentByArrival: "When they arrive",
  statsSegmentThisGroup: "This group",
  statsSegmentAll: "Everyone",
  statsSegmentShareRow: "This group {0} · everyone {1}",
  // Arrival bands
  statsArrivalEarly: "Before the start",
  statsArrivalFirstHour: "First hour",
  statsArrivalSecondHour: "Second hour",
  statsArrivalLater: "2 hours or later",
  statsOpenEventHint: "Tap a bar to open that event.",
  // Trend and people
  statsSegmentTrend: "At each event",
  statsSegmentTrendSeries: "Of who came",
  statsSegmentPeopleList: "Who they are",
  statsSegmentCameMissed: "Came {0} · missed {1}",
  statsSegmentPersonHeader: "Person",
  statsSegmentCameHeader: "Came",
  statsSegmentMissedHeader: "Missed",
  statsSegmentLastHeader: "Last time",
  // Period crowd (Fidelidad, all events)
  statsPeriodCrowd: "Who came",
  statsPeriodCrowdHint:
    "Each face is a person, in rows by how many times they came.",
  statsCrowdRecent: "Came to one of the last 3 events",
  statsCrowdNotRecent: "Has not come lately",
  statsCrowdRecentHeader: "Lately",
  statsCrowdMore: "and {0} more",
  statsCrowdCameTimes: "Came {0} times",
  statsCrowdCameOnce: "Came once",
  statsCrowdLast: "Last time: {0}",
  // First timers per event
  statsFirstTimersByEvent: "First timers, event by event",
  statsFirstTimersHint:
    "Each row is an event and its first timers. Vivid: came back later. Faded: not yet.",
  statsFirstTimersBack: "{0} of {1} came back",
  statsFirstTimersNone: "Nobody new",
  statsFirstTimersNewHeader: "First timers",
  statsFirstTimersBackHeader: "Came back",
};

export const es: Record<keyof typeof en, string> = {
  // Picker and panel
  statsSegmentPick: "Ver un grupo en detalle",
  statsSegmentPickHint: "Tocá una barra o un grupo para ver todo sobre él.",
  statsSegmentTitle: "En detalle: {0}",
  statsSegmentClose: "Cerrar el detalle",
  statsSegmentEveryone: "Todos: {0}",
  statsSegmentEmpty: "No hay nadie en este grupo con estos filtros.",
  statsSegmentNoteRsvp:
    "Personas que lo hicieron al menos una vez. Sus números cuentan todas sus inscripciones con estos filtros.",
  statsSegmentNoteVisits:
    "Veces que vino cada persona con estos filtros. Sus números cuentan todas sus inscripciones.",
  // Headline cards
  statsSegmentPeople: "Personas",
  statsSegmentPeopleShare: "{0} de todos los que vinieron",
  statsSegmentAttended: "Asistencias",
  statsSegmentAvgVisits: "Visitas por persona",
  statsSegmentNoShow: "No vinieron",
  statsSegmentFirstTimers: "Primera vez",
  statsSegmentCameBack: "Volvieron después de la primera vez",
  statsSegmentMedianAge: "Edad típica",
  statsSegmentArrival: "Llegada típica",
  statsSegmentLead: "Se anotan típicamente",
  statsSegmentAtStart: "Al inicio",
  statsSegmentAfterStartShort: "después del inicio",
  statsSegmentBeforeStartShort: "antes del inicio",
  statsSegmentLeadDays: "{0} días antes",
  statsSegmentLeadOneDay: "1 día antes",
  statsSegmentLeadSameDay: "El mismo día",
  // Splits
  statsSegmentByGender: "Por género",
  statsSegmentByAge: "Por edad",
  statsSegmentByVisits: "Cada cuánto vienen",
  statsSegmentByLead: "Con cuánta anticipación se anotan",
  statsSegmentByArrival: "A qué hora llegan",
  statsSegmentThisGroup: "Este grupo",
  statsSegmentAll: "Todos",
  statsSegmentShareRow: "Este grupo {0} · todos {1}",
  // Arrival bands
  statsArrivalEarly: "Antes del inicio",
  statsArrivalFirstHour: "Primera hora",
  statsArrivalSecondHour: "Segunda hora",
  statsArrivalLater: "Después de 2 horas",
  statsOpenEventHint: "Tocá una barra para abrir ese evento.",
  // Trend and people
  statsSegmentTrend: "En cada evento",
  statsSegmentTrendSeries: "De los que vinieron",
  statsSegmentPeopleList: "Quiénes son",
  statsSegmentCameMissed: "Vino {0} · faltó {1}",
  statsSegmentPersonHeader: "Persona",
  statsSegmentCameHeader: "Vino",
  statsSegmentMissedHeader: "Faltó",
  statsSegmentLastHeader: "Última vez",
  // Period crowd (Fidelidad, all events)
  statsPeriodCrowd: "Quiénes vinieron",
  statsPeriodCrowdHint:
    "Cada cara es una persona, en filas según cuántas veces vino.",
  statsCrowdRecent: "Vino a alguno de los últimos 3 eventos",
  statsCrowdNotRecent: "No viene hace un tiempo",
  statsCrowdRecentHeader: "Últimamente",
  statsCrowdMore: "y {0} más",
  statsCrowdCameTimes: "Vino {0} veces",
  statsCrowdCameOnce: "Vino una vez",
  statsCrowdLast: "Última vez: {0}",
  // First timers per event
  statsFirstTimersByEvent: "Primera vez, evento por evento",
  statsFirstTimersHint:
    "Cada fila es un evento con la gente que vino por primera vez. Color: volvió después. Gris: todavía no.",
  statsFirstTimersBack: "Volvieron {0} de {1}",
  statsFirstTimersNone: "Nadie nuevo",
  statsFirstTimersNewHeader: "Primera vez",
  statsFirstTimersBackHeader: "Volvieron",
};

// Sign-up alerts (web push): the opt-in banner, the bell menu and its toasts.
// Every key needs an English and a Spanish string; `es` is typed against `en`
// so a missing translation fails the typecheck.

export const en = {
  pushOptInTitle: "New sign-up alerts",
  pushOptInBody:
    "Turn on alerts to get a notification whenever someone signs up for an Alter on the website. That is the only thing we will ever send: no spam, no fluff.",
  pushOptInEnable: "Turn on alerts",
  pushOptInLater: "Not now",
  pushEnabling: "Turning on…",
  pushIosInstall:
    'On iPhone, alerts only work with Velvet on the Home Screen: tap Share, then "Add to Home Screen", open Velvet from that icon, sign in there and turn them on.',
  pushDenied:
    "You blocked notifications for this site. To get alerts, allow them in your browser settings.",
  pushUnsupported:
    "This browser cannot receive alerts. Try Chrome, Firefox or Edge, or on iPhone, Velvet on the Home Screen.",
  pushEnabledToast:
    "Done: this device will get an alert when someone signs up on the website.",
  pushDisabledToast: "Alerts turned off on this device.",
  pushEnableFailed: "Could not turn on alerts. Try again.",
  pushMenuLabel: "Sign-up alerts",
  pushMenuOn: "Alerts on for this device",
  pushMenuOff: "Alerts off for this device",
  pushMenuTurnOff: "Turn off alerts",
  failedLoadPushConfig: "Could not load the alerts settings.",
};

export const es: Record<keyof typeof en, string> = {
  pushOptInTitle: "Avisos de solicitudes nuevas",
  pushOptInBody:
    "Activá los avisos y te llega una notificación cada vez que alguien se anota por la web para un Alter. Es lo único que te vamos a mandar: nada de spam ni pavadas.",
  pushOptInEnable: "Activar avisos",
  pushOptInLater: "Ahora no",
  pushEnabling: "Activando…",
  pushIosInstall:
    'En iPhone los avisos solo andan con Velvet en la pantalla de inicio: tocá Compartir, después "Agregar a inicio", y abrí Velvet desde ese ícono, iniciá sesión ahí y activalos.',
  pushDenied:
    "Bloqueaste las notificaciones de este sitio. Para recibir los avisos, habilitalas en los ajustes del navegador.",
  pushUnsupported:
    "Este navegador no puede recibir avisos. Probá con Chrome, Firefox o Edge, o en iPhone con Velvet en la pantalla de inicio.",
  pushEnabledToast:
    "Listo: te vamos a avisar en este dispositivo cuando alguien se anote por la web.",
  pushDisabledToast: "Avisos desactivados en este dispositivo.",
  pushEnableFailed: "No se pudieron activar los avisos. Probá de nuevo.",
  pushMenuLabel: "Avisos de solicitudes",
  pushMenuOn: "Avisos activados en este dispositivo",
  pushMenuOff: "Avisos desactivados en este dispositivo",
  pushMenuTurnOff: "Desactivar avisos",
  failedLoadPushConfig: "No se pudo cargar la configuración de los avisos.",
};

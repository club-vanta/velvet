import { useId, useState } from "react";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import { usePushDevice } from "../hooks/usePushDevice";
import {
  dismissPrompt,
  isPromptDismissed,
  isTurnedOff,
} from "../lib/promptDismissal";

/**
 * Asks an org admin to turn on sign-up alerts, at the top of the dashboard.
 * It shows only when push is on, the user is eligible, alerts are off here,
 * and "Not now" was not chosen in the last 30 days. When the browser blocks
 * or cannot do alerts, the bell menu explains it instead.
 */
export function PushOptInBanner() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const headingId = useId();
  const { available, state, busy, enable } = usePushDevice();
  // The user loads after the first render, so the stored choice is read
  // per render, not once: a value read before the user exists would hide the
  // banner for good.
  const [mountedAt] = useState(() => Date.now());
  const [dismissedNow, setDismissedNow] = useState(false);
  const dismissed =
    dismissedNow ||
    !user ||
    isTurnedOff(user.id) ||
    isPromptDismissed(user.id, mountedAt);

  const needsInstall = state === "needs-install";
  if (!available || dismissed || (state !== "off" && !needsInstall))
    return null;

  function notNow() {
    if (user) dismissPrompt(user.id, Date.now());
    setDismissedNow(true);
  }

  return (
    <Card role="region" aria-labelledby={headingId} data-cy="push-optin">
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <BellRing className="h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="flex-1 space-y-1">
          <h2 id={headingId} className="font-semibold">
            {t("pushOptInTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t(needsInstall ? "pushIosInstall" : "pushOptInBody")}
          </p>
        </div>
        <div className="flex gap-2">
          {!needsInstall && (
            <Button
              data-cy="push-optin-enable"
              disabled={busy}
              aria-busy={busy}
              onClick={() => void enable()}
            >
              {busy ? t("pushEnabling") : t("pushOptInEnable")}
            </Button>
          )}
          <Button variant="ghost" data-cy="push-optin-later" onClick={notNow}>
            {t("pushOptInLater")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

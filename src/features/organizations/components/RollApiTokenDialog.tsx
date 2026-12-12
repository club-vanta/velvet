import { useId, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { formatDateTime } from "@/lib/format";
import { useRollApiToken } from "../api/useApiTokens";
import {
  DEFAULT_GRACE_SECONDS,
  GRACE_OPTIONS,
  inGrace,
} from "../lib/apiTokens";
import { ApiTokenSecretDialog } from "./ApiTokenSecretDialog";

type ApiToken = components["schemas"]["ApiToken"];

/**
 * Replaces a token's secret, keeping the current one valid for a grace
 * period, then shows the new secret. Rolling again during a grace period
 * ends the previous secret at once, so the dialog warns first.
 */
export function RollApiTokenDialog({
  orgId,
  token,
  onClose,
}: {
  orgId: string;
  token: ApiToken;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [graceSeconds, setGraceSeconds] = useState(DEFAULT_GRACE_SECONDS);
  const roll = useRollApiToken(orgId);
  const graceLabelId = useId();

  if (roll.data)
    return <ApiTokenSecretDialog token={roll.data} onClose={onClose} />;

  const graceLabel = GRACE_OPTIONS.find((o) => o.seconds === graceSeconds);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm" data-cy="api-token-roll-dialog">
        <DialogHeader>
          <DialogTitle>
            {t("rollApiTokenTitle").replace("{0}", token.name)}
          </DialogTitle>
          <DialogDescription>{t("rollApiTokenBody")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {token.prev_expires_at && inGrace(token, new Date()) && (
            <Alert variant="destructive" data-cy="api-token-roll-warning">
              <AlertDescription>
                {t("rollInGraceWarning").replace(
                  "{0}",
                  formatDateTime(token.prev_expires_at),
                )}
              </AlertDescription>
            </Alert>
          )}
          <div className="space-y-1">
            <span id={graceLabelId} className="text-sm font-medium">
              {t("rollGrace")}
            </span>
            <Select
              value={String(graceSeconds)}
              onValueChange={(v) => v !== null && setGraceSeconds(Number(v))}
            >
              <SelectTrigger
                aria-labelledby={graceLabelId}
                className="w-full"
                data-cy="api-token-grace"
              >
                <SelectValue data-cy="api-token-grace-value">
                  {graceLabel && t(graceLabel.label)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {GRACE_OPTIONS.map(({ seconds, label }) => (
                  <SelectItem key={seconds} value={String(seconds)}>
                    {t(label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            data-cy="api-token-roll-submit"
            disabled={roll.isPending}
            onClick={() => roll.mutate({ tokenId: token.id, graceSeconds })}
          >
            {roll.isPending ? t("rolling") : t("rollApiToken")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

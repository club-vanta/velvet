import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { components } from "@/api/types";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { useLanguage } from "@/lib/i18n";

type ApiTokenCreated = components["schemas"]["ApiTokenCreated"];

/**
 * The secret of a token just created or rolled, shown this once. It lives in
 * the props of this dialog only: closing it forgets the secret.
 */
export function ApiTokenSecretDialog({
  token,
  onClose,
}: {
  token: ApiTokenCreated;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const { copied, copy } = useCopyToClipboard();
  const inputId = useId();

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-cy="api-token-secret-dialog">
        <DialogHeader>
          <DialogTitle>
            {t("apiTokenSecretTitle").replace("{0}", token.name)}
          </DialogTitle>
          <DialogDescription data-cy="api-token-secret-once">
            {t("apiTokenSecretOnce")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1 py-2">
          <label htmlFor={inputId} className="text-sm font-medium">
            {t("apiTokenSecret")}
          </label>
          <Input
            id={inputId}
            readOnly
            value={token.secret}
            className="font-mono text-xs"
            data-cy="api-token-secret"
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            data-cy="api-token-copy"
            onClick={() => copy(token.secret)}
          >
            {copied ? t("secretCopied") : t("copySecret")}
          </Button>
          <Button data-cy="api-token-secret-close" onClick={onClose}>
            {t("close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "@/lib/i18n";
import { useCreateApiToken } from "../api/useApiTokens";
import {
  API_TOKEN_PERMISSIONS,
  expiresAtFromDate,
  type ApiTokenPermission,
} from "../lib/apiTokens";
import { ApiTokenSecretDialog } from "./ApiTokenSecretDialog";

/** Names a new token, picks its permissions and expiry, then shows its secret. */
export function CreateApiTokenDialog({
  orgId,
  onClose,
}: {
  orgId: string;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [permissions, setPermissions] = useState<ApiTokenPermission[]>([]);
  const [expiresOn, setExpiresOn] = useState("");
  const create = useCreateApiToken(orgId);
  const nameId = useId();
  const expiresId = useId();
  const expiresHintId = useId();
  const permId = useId();
  const formId = useId();

  if (create.data)
    return <ApiTokenSecretDialog token={create.data} onClose={onClose} />;

  const trimmed = name.trim();
  const canCreate = trimmed !== "" && permissions.length > 0;

  function togglePermission(value: ApiTokenPermission, on: boolean) {
    setPermissions((current) =>
      on ? [...current, value] : current.filter((p) => p !== value),
    );
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm" data-cy="api-token-create-dialog">
        <DialogHeader>
          <DialogTitle>{t("newApiTokenTitle")}</DialogTitle>
        </DialogHeader>
        <form
          id={formId}
          className="space-y-4 py-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!canCreate) return;
            create.mutate({
              name: trimmed,
              permissions,
              expires_at: expiresAtFromDate(expiresOn),
            });
          }}
        >
          <div className="space-y-1">
            <label htmlFor={nameId} className="text-sm font-medium">
              {t("name")}
            </label>
            <Input
              id={nameId}
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              data-cy="api-token-name"
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">
              {t("apiTokenPermissions")}
            </legend>
            {API_TOKEN_PERMISSIONS.map(({ value, label }) => (
              <div key={value} className="flex items-center gap-2">
                <Checkbox
                  id={`${permId}-${value}`}
                  checked={permissions.includes(value)}
                  onCheckedChange={(on) => togglePermission(value, on)}
                  data-cy={`api-token-perm-${value}`}
                />
                <label htmlFor={`${permId}-${value}`} className="text-sm">
                  {t(label)}
                </label>
              </div>
            ))}
          </fieldset>
          <div className="space-y-1">
            <label htmlFor={expiresId} className="text-sm font-medium">
              {t("apiTokenExpiresOptional")}
            </label>
            <Input
              id={expiresId}
              type="date"
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
              aria-describedby={expiresHintId}
              data-cy="api-token-expires"
            />
            <p id={expiresHintId} className="text-xs text-muted-foreground">
              {t("apiTokenNoExpiryHint")}
            </p>
          </div>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            form={formId}
            data-cy="api-token-create-submit"
            disabled={!canCreate || create.isPending}
          >
            {create.isPending ? t("creating") : t("create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

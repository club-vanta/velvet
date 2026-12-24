import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { useDeleteApiToken } from "../api/useApiTokens";

type ApiToken = components["schemas"]["ApiToken"];

/** Confirms, then deletes a token: it stops working at once, for good. */
export function DeleteApiTokenDialog({
  orgId,
  token,
  onClose,
  onDeleted,
}: {
  orgId: string;
  token: ApiToken;
  /** Cancel or dismiss. */
  onClose: () => void;
  /** Only after the delete succeeded. */
  onDeleted: () => void;
}) {
  const { t } = useLanguage();
  const remove = useDeleteApiToken(orgId);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm" data-cy="api-token-delete-dialog">
        <DialogHeader>
          <DialogTitle>
            {t("deleteApiTokenTitle").replace("{0}", token.name)}
          </DialogTitle>
          <DialogDescription data-cy="api-token-delete-body">
            {t("deleteApiTokenBody")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            variant="destructive"
            data-cy="api-token-delete-confirm"
            disabled={remove.isPending}
            onClick={() => remove.mutate(token.id, { onSuccess: onDeleted })}
          >
            {remove.isPending ? t("deletingApiToken") : t("deleteApiToken")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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
import { useDeleteOrgRole } from "../api/useOrgRoles";

type OrgRole = components["schemas"]["OrgRolePublic"];

/** Confirms, then deletes a custom role that nobody has. */
export function DeleteRoleDialog({
  orgId,
  role,
  onDeleted,
  onClose,
}: {
  orgId: string;
  role: OrgRole;
  onDeleted: () => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const remove = useDeleteOrgRole(orgId);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm" data-cy="role-delete-dialog">
        <DialogHeader>
          <DialogTitle>
            {t("deleteRoleTitle").replace("{0}", role.name)}
          </DialogTitle>
          <DialogDescription>{t("deleteRoleBody")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            variant="destructive"
            data-cy="role-delete-confirm"
            disabled={remove.isPending}
            onClick={() => remove.mutate(role.id, { onSuccess: onDeleted })}
          >
            {remove.isPending ? t("deletingRole") : t("deleteRole")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

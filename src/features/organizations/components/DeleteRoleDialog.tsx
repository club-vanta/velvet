import { ConfirmDialog } from "@/components/ConfirmDialog";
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
    <ConfirmDialog
      title={t("deleteRoleTitle").replace("{0}", role.name)}
      description={t("deleteRoleBody")}
      confirmLabel={t("deleteRole")}
      pendingLabel={t("deletingRole")}
      destructive
      isPending={remove.isPending}
      onConfirm={() => remove.mutate(role.id, { onSuccess: onDeleted })}
      onClose={onClose}
      data-cy="role-delete-dialog"
    />
  );
}

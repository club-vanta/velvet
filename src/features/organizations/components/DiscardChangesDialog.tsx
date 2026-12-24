import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useLanguage } from "@/lib/i18n";

/** Asks before unsaved permission changes are thrown away. */
export function DiscardChangesDialog({
  roleName,
  onDiscard,
  onKeepEditing,
}: {
  roleName: string;
  onDiscard: () => void;
  onKeepEditing: () => void;
}) {
  const { t } = useLanguage();
  return (
    <ConfirmDialog
      title={t("roleDiscardTitle").replace("{0}", roleName)}
      description={t("roleDiscardBody")}
      confirmLabel={t("roleDiscard")}
      cancelLabel={t("roleKeepEditing")}
      destructive
      isPending={false}
      onConfirm={onDiscard}
      onClose={onKeepEditing}
      data-cy="role-discard-dialog"
    />
  );
}

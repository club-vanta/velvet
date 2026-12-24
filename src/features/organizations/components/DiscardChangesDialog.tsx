import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useLanguage } from "@/lib/i18n";

/** Asks before unsaved changes (to a role or a token) are thrown away. */
export function DiscardChangesDialog({
  title,
  onDiscard,
  onKeepEditing,
  "data-cy": dataCy,
}: {
  title: string;
  onDiscard: () => void;
  onKeepEditing: () => void;
  "data-cy": string;
}) {
  const { t } = useLanguage();
  return (
    <ConfirmDialog
      title={title}
      description={t("roleDiscardBody")}
      confirmLabel={t("roleDiscard")}
      cancelLabel={t("roleKeepEditing")}
      destructive
      isPending={false}
      onConfirm={onDiscard}
      onClose={onKeepEditing}
      data-cy={dataCy}
    />
  );
}

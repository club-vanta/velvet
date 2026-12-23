import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
    <Dialog open onOpenChange={(o) => !o && onKeepEditing()}>
      <DialogContent className="max-w-sm" data-cy="role-discard-dialog">
        <DialogHeader>
          <DialogTitle>
            {t("roleDiscardTitle").replace("{0}", roleName)}
          </DialogTitle>
          <DialogDescription>{t("roleDiscardBody")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={onKeepEditing}
            data-cy="role-keep-editing"
          >
            {t("roleKeepEditing")}
          </Button>
          <Button
            variant="destructive"
            onClick={onDiscard}
            data-cy="role-discard-confirm"
          >
            {t("roleDiscard")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

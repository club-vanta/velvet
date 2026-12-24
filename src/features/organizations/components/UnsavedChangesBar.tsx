import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";

/**
 * Floats at the bottom of the screen while a role has unsaved changes. The
 * window scrolls, not `main`, so it is fixed rather than sticky. On phones it
 * sits above the bottom nav (4rem); on desktop at the right, clear of the
 * sidebar. The section leaves room for it at its end.
 */
export function UnsavedChangesBar({
  saving,
  onSave,
  onDiscard,
}: {
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div
      className="fixed inset-x-4 bottom-[calc(4rem+0.5rem)] z-20 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-4 py-3 shadow-lg md:inset-x-auto md:right-6 md:bottom-6 md:w-[26rem]"
      data-cy="role-unsaved-bar"
    >
      <p className="text-sm font-medium" aria-hidden="true">
        {t("roleUnsaved")}
      </p>
      <div className="flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onDiscard}
          disabled={saving}
          data-cy="role-discard"
        >
          {t("roleDiscard")}
        </Button>
        <Button
          size="sm"
          onClick={onSave}
          disabled={saving}
          data-cy="role-save"
        >
          {saving ? t("roleSaving") : t("roleSave")}
        </Button>
      </div>
    </div>
  );
}

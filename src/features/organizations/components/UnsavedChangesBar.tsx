import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";

/**
 * Floats at the bottom of the screen while a draft has unsaved changes. The
 * window scrolls, not `main`, so it is fixed rather than sticky. On phones it
 * sits above the bottom nav (4rem); on desktop at the right, clear of the
 * sidebar. A spacer where it is rendered keeps the end of the screen clear
 * of it, measured, since a reason can wrap to several lines. With
 * `blockedReason` Save is off and the bar says why.
 */
export function UnsavedChangesBar({
  saving,
  onSave,
  onDiscard,
  label,
  cyPrefix = "role",
  blockedReason,
}: {
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  /** Defaults to the roles' "You have unsaved changes". */
  label?: string;
  /** Prefix of the data-cy of the bar, Save and Discard. */
  cyPrefix?: string;
  /** Why Save cannot run yet; `id` is what Save's `aria-describedby` points to. */
  blockedReason?: { id: string; text: string };
}) {
  const { t } = useLanguage();
  const barRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const observer = new ResizeObserver(() => setHeight(bar.offsetHeight));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div aria-hidden="true" style={{ height: `calc(${height}px + 1rem)` }} />
      <div
        ref={barRef}
        className="fixed inset-x-4 bottom-[calc(4rem+0.5rem)] z-20 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-4 py-3 shadow-lg md:inset-x-auto md:right-6 md:bottom-6 md:w-[26rem]"
        data-cy={`${cyPrefix}-unsaved-bar`}
      >
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium" aria-hidden="true">
            {label ?? t("roleUnsaved")}
          </p>
          {blockedReason && (
            <p
              id={blockedReason.id}
              className="text-xs text-muted-foreground"
              data-cy="unsaved-bar-blocked-reason"
            >
              {blockedReason.text}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onDiscard}
            disabled={saving}
            data-cy={`${cyPrefix}-discard`}
          >
            {t("roleDiscard")}
          </Button>
          <Button
            size="sm"
            onClick={onSave}
            disabled={saving || !!blockedReason}
            aria-describedby={blockedReason?.id}
            data-cy={`${cyPrefix}-save`}
          >
            {saving ? t("roleSaving") : t("roleSave")}
          </Button>
        </div>
      </div>
    </>
  );
}

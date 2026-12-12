import { Link } from "react-router-dom";
import { badgeVariants } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * "2 pending" in a meetup row, linking to the meetup's sign-up requests tab.
 * The visible text is short; a screen reader also hears "(sign-up requests)".
 * Nothing pending, nothing shown.
 */
export function PendingRequestsBadge({
  meetupId,
  count,
  className,
}: {
  meetupId: string;
  count: number;
  className?: string;
}) {
  const { t } = useLanguage();
  if (count === 0) return null;

  return (
    <Link
      to={`/meetups/${meetupId}?tab=requests`}
      className={cn(
        badgeVariants(),
        "border-amber-500/30 bg-amber-500/10 text-amber-800 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-amber-200",
        className,
      )}
      data-cy="meetup-badge-requests"
    >
      {count === 1
        ? t("pendingBadgeOne")
        : t("pendingBadge").replace("{0}", String(count))}
      <span className="sr-only">{t("pendingBadgeSuffix")}</span>
    </Link>
  );
}

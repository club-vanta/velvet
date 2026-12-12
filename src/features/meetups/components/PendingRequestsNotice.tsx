import { Link } from "react-router-dom";
import { useLanguage } from "@/lib/i18n";

const ACTION_CLASS =
  "rounded-sm font-medium text-foreground underline underline-offset-2 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * "3 pending requests · Review", inside the meetup it belongs to. Review is
 * a button on the meetup's own page (it switches the tab) and a link
 * elsewhere. Nothing pending, nothing shown.
 */
export function PendingRequestsNotice({
  count,
  action,
}: {
  count: number;
  action: { onReview: () => void } | { to: string };
}) {
  const { t } = useLanguage();
  if (count === 0) return null;

  const text =
    count === 1
      ? t("pendingRequestsOne")
      : t("pendingRequestsMany").replace("{0}", String(count));

  return (
    <p
      className="flex flex-wrap items-center gap-x-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200"
      data-cy="pending-requests-notice"
    >
      <span data-cy="pending-requests-text">{text}</span>
      <span aria-hidden="true">·</span>
      {"onReview" in action ? (
        <button
          type="button"
          className={ACTION_CLASS}
          onClick={action.onReview}
          data-cy="pending-requests-review"
        >
          {t("reviewRequests")}
        </button>
      ) : (
        <Link
          to={action.to}
          className={ACTION_CLASS}
          data-cy="pending-requests-review"
        >
          {t("reviewRequests")}
        </Link>
      )}
    </p>
  );
}

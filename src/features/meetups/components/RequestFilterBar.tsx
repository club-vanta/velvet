import { useLanguage, type TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  REQUEST_FILTERS,
  type RequestFilter,
} from "../lib/registrationRequests";

const LABEL: Record<RequestFilter, TranslationKey> = {
  pending: "requestFilterPending",
  approved: "requestFilterApproved",
  rejected: "requestFilterRejected",
  expired: "requestFilterExpired",
};

/**
 * Which requests to show, each with its count. Expired requests only exist
 * once a meetup is finalized, so that filter shows only when there are some.
 */
export function RequestFilterBar({
  filter,
  counts,
  onFilter,
}: {
  filter: RequestFilter;
  counts: Record<RequestFilter, number>;
  onFilter: (filter: RequestFilter) => void;
}) {
  const { t } = useLanguage();
  return (
    <div
      role="group"
      aria-label={t("requestFilters")}
      className="flex flex-wrap items-center gap-1 text-sm"
    >
      {REQUEST_FILTERS.filter((f) => f !== "expired" || counts.expired > 0).map(
        (f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={active}
              onClick={() => onFilter(f)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                active ? "bg-muted text-foreground" : "text-muted-foreground",
              )}
              data-cy={`request-filter-${f}`}
            >
              {t(LABEL[f])}
              <span className="tabular-nums" data-cy="request-filter-count">
                {counts[f]}
              </span>
            </button>
          );
        },
      )}
    </div>
  );
}

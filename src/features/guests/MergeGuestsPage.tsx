import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsOrgAdmin, useOrg } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import { GuestNotFoundError, useGuest } from "./api/useGuest";
import { useMergeGuests } from "./api/useMergeGuests";
import { GuestProfileUnavailable } from "./components/GuestProfileUnavailable";
import { MergeComparison } from "./components/MergeComparison";
import { MergePicker } from "./components/MergePicker";
import { NoOrganization } from "./components/NoOrganization";
import { useLeaveOnOrgSwitch } from "./hooks/useLeaveOnOrgSwitch";
import { mergePreview } from "./lib/mergePreview";

/**
 * /guests/:guestId/merge?with=<otherId>: merges `with` into `guestId`, the
 * guest that stays. Without `with`, it first picks the other guest. Only an
 * org admin merges; staff who open the URL are told so. Rendered by
 * MergeGuestsRoute, keyed by both ids.
 */
export function MergeGuestsPage() {
  const { t } = useLanguage();
  const { guestId = "" } = useParams<{ guestId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  // A guest cannot be merged into itself: show the picker instead.
  const withId = searchParams.get("with") ?? "";
  const otherId = withId === guestId ? "" : withId;
  const { activeOrg } = useOrg();
  const isOrgAdmin = useIsOrgAdmin();
  useLeaveOnOrgSwitch(activeOrg?.org_id ?? "");

  if (!activeOrg) return <NoOrganization />;

  return (
    <div
      className="@container mx-auto max-w-2xl space-y-6"
      data-cy="merge-page"
    >
      <Link
        to={`/guests/${guestId}`}
        data-cy="merge-back"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("backToGuest")}
      </Link>
      <h1 className="text-2xl font-semibold">{t("mergeTitle")}</h1>
      {!isOrgAdmin ? (
        <p className="text-sm text-muted-foreground" data-cy="merge-admin-only">
          {t("mergeAdminOnly")}
        </p>
      ) : otherId ? (
        <MergeSection guestId={guestId} otherId={otherId} />
      ) : (
        <MergePicker
          guestId={guestId}
          onPick={(id) => setSearchParams({ with: id })}
        />
      )}
    </div>
  );
}

/** Loads both guests and compares them. */
function MergeSection({
  guestId,
  otherId,
}: {
  guestId: string;
  otherId: string;
}) {
  const navigate = useNavigate();
  const keepQ = useGuest(guestId);
  const absorbQ = useGuest(otherId);
  const merge = useMergeGuests(guestId);

  const failed = [keepQ, absorbQ].find((q) => q.isError);
  if (failed) {
    return (
      <GuestProfileUnavailable
        Title="h2"
        notFound={failed.error instanceof GuestNotFoundError}
        onRetry={() => void failed.refetch()}
      />
    );
  }
  if (!keepQ.data || !absorbQ.data) {
    return <Skeleton className="h-64 w-full" data-cy="merge-loading" />;
  }
  return (
    <MergeComparison
      keep={keepQ.data}
      absorb={absorbQ.data}
      preview={mergePreview(keepQ.data, absorbQ.data)}
      isPending={merge.isPending}
      onSwap={() => navigate(`/guests/${otherId}/merge?with=${guestId}`)}
      onConfirm={() =>
        merge.mutate(otherId, {
          onSuccess: () => navigate(`/guests/${guestId}`),
        })
      }
    />
  );
}

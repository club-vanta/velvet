import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n";

/** Placeholders while the org's roles load, or the error with a retry. */
export function RolesLoadState({
  isLoading,
  isError,
  isFetching,
  onRetry,
}: {
  isLoading: boolean;
  isError: boolean;
  /** A query with data keeps its error while it refetches: Retry waits for it. */
  isFetching: boolean;
  onRetry: () => void;
}) {
  const { t } = useLanguage();
  if (isError) {
    return (
      <Alert variant="destructive" data-cy="roles-error">
        <AlertDescription className="flex items-center justify-between">
          {t("failedLoadRoles")}
          <Button
            variant="ghost"
            size="sm"
            onClick={onRetry}
            disabled={isFetching}
          >
            {t("retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (!isLoading) return null;
  return (
    <div className="space-y-2" data-cy="roles-loading">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

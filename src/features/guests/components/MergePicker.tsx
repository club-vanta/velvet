import { GuestAvatar } from "@/components/GuestAvatar";
import { ShowMoreButton } from "@/components/ListToolbar";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAllGuests, useGuestSearch } from "@/domain/guest";
import { useIncrementalList } from "@/hooks/useIncrementalList";
import { useLanguage } from "@/lib/i18n";

/**
 * Picks the guest to merge into `guestId`: the org's directory, searchable
 * by name or Mazmo handle, without the guest itself.
 */
export function MergePicker({
  guestId,
  onPick,
}: {
  guestId: string;
  onPick: (otherId: string) => void;
}) {
  const { t } = useLanguage();
  const allGuestsQ = useAllGuests();
  // The React Compiler caches this, so typing doesn't re-fold the directory.
  const others = (allGuestsQ.data?.guests ?? []).filter(
    (g) => g.id !== guestId,
  );
  const { search, setSearch, filtered = [], query } = useGuestSearch(others);
  const { visible, nextCount, showMore } = useIncrementalList(filtered, query);

  return (
    <div className="space-y-3" data-cy="merge-picker">
      <Input
        aria-label={t("mergePickGuest")}
        placeholder={t("mergePickGuest")}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        data-cy="merge-search"
      />
      {allGuestsQ.isLoading && (
        <div className="space-y-2" data-cy="merge-picker-loading">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      )}
      {allGuestsQ.isError && (
        <p className="text-sm text-destructive" data-cy="merge-picker-error">
          {t("failedLoadGuestListShort")}
        </p>
      )}
      {allGuestsQ.isSuccess && filtered.length === 0 && (
        <p
          className="py-4 text-center text-sm text-muted-foreground"
          data-cy="merge-picker-empty"
        >
          {t("noGuestsMatchSearch")}
        </p>
      )}
      <ul className="space-y-1">
        {visible?.map((guest) => (
          <li key={guest.id}>
            <button
              type="button"
              data-cy={`merge-candidate-${guest.id}`}
              onClick={() => onPick(guest.id)}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <GuestAvatar
                name={guest.displayname}
                src={guest.mazmo_profile?.avatar_url}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {guest.displayname}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {guest.mazmo_handle
                    ? `@${guest.mazmo_handle}`
                    : t("noMazmoHandle")}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <ShowMoreButton count={nextCount} onShowMore={showMore} />
    </div>
  );
}

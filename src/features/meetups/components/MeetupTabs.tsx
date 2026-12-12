import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/lib/i18n";
import type { MeetupTab } from "../hooks/useMeetupTab";

const isMeetupTab = (value: unknown): value is MeetupTab =>
  value === "guests" || value === "requests";

/**
 * The meetup page's two lists: its guests, and the sign-up requests from
 * the site with how many are pending. Only the open tab is mounted, so the
 * requests are fetched when someone looks at them.
 */
export function MeetupTabs({
  tab,
  onTab,
  pendingCount,
  guests,
  requests,
}: {
  tab: MeetupTab;
  onTab: (tab: MeetupTab) => void;
  pendingCount: number;
  guests: ReactNode;
  requests: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <Tabs value={tab} onValueChange={(v) => isMeetupTab(v) && onTab(v)}>
      <TabsList>
        <TabsTrigger value="guests" data-cy="meetup-tab-guests">
          {t("meetupTabGuests")}
        </TabsTrigger>
        <TabsTrigger value="requests" data-cy="meetup-tab-requests">
          {t("meetupTabRequests")}
          {pendingCount > 0 && (
            <span
              className="rounded-full bg-amber-500/15 px-1.5 text-xs tabular-nums text-amber-800 dark:text-amber-200"
              data-cy="meetup-tab-requests-count"
            >
              {pendingCount}
            </span>
          )}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="guests" className="mt-4 space-y-6">
        {guests}
      </TabsContent>
      <TabsContent value="requests" className="mt-4">
        {requests}
      </TabsContent>
    </Tabs>
  );
}

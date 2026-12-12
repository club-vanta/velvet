import { useUrlView } from "@/hooks/useUrlView";

export type MeetupTab = "guests" | "requests";

const TABS: readonly MeetupTab[] = ["guests", "requests"];

/**
 * The meetup page's tab, kept in `?tab=` so a link (the dashboard's pending
 * notice) opens the requests. Switching tabs replaces the history entry:
 * Back leaves the meetup.
 */
export function useMeetupTab() {
  const [tab, setTab] = useUrlView("tab", TABS, "guests", { replace: true });
  return { tab, setTab };
}

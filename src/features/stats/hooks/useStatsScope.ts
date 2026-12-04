import { createContext, use } from "react";
import type { StatsQuery } from "@/api/statsQuery";

/**
 * The org and filters every stats tab shows, and the way to select one
 * event, for parts deep inside a tab.
 */
export type StatsScope = {
  orgId: string;
  query: StatsQuery | null;
  onShowEvent: (meetupId: string) => void;
};

export const StatsScopeContext = createContext<StatsScope | null>(null);

/** The stats page's org and filters. Only valid under the stats page. */
export function useStatsScope(): StatsScope {
  const scope = use(StatsScopeContext);
  if (!scope) throw new Error("useStatsScope must be used under StatsPage");
  return scope;
}

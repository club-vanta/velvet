import type { StatsQuery } from "@/api/statsQuery";
import type { StatsPeriodChoice } from "./statsPeriod";

/** What every stats tab gets from the page, which owns the filters. */
export type StatsTabProps = {
  orgId: string;
  /** null while the filters are not ready; the tab must not fetch yet. */
  query: StatsQuery | null;
  /** The picked period by name, for the comparison lines. */
  period: StatsPeriodChoice;
  /** Clears the selected event, the way out of an error about it. */
  onShowAll: () => void;
  /** Selects one event, which a bar of a per-event chart offers. */
  onShowEvent: (meetupId: string) => void;
};

import { skipToken, useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { statsSegmentKey } from "@/api/queryKeys";
import type { StatsQuery } from "@/api/statsQuery";
import { useLanguage } from "@/lib/i18n";
import type { Segment } from "../lib/segment";

/**
 * Everything about one group of people in the stats filters, next to
 * everyone. `query` is null while the filters are not ready.
 */
export function useSegmentStats(
  orgId: string,
  query: StatsQuery | null,
  segment: Segment,
) {
  const { t } = useLanguage();
  return useQuery({
    queryKey: statsSegmentKey(orgId, query, segment),
    queryFn:
      orgId && query
        ? async () => {
            const { data, error } = await api.GET(
              "/organizations/{org_id}/stats/segment",
              {
                params: {
                  path: { org_id: orgId },
                  query: {
                    kind: segment.kind,
                    value: segment.value,
                    from: query.from,
                    to: query.to,
                    meetup_id: query.meetupId,
                  },
                },
              },
            );
            if (error) throw new Error(t("failedLoadOrgStats"));
            return data;
          }
        : skipToken,
  });
}

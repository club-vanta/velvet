import { skipToken, useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { statsSegmentKey } from "@/api/queryKeys";
import { statsQueryParams, type StatsQuery } from "@/api/statsQuery";
import { useLanguage } from "@/lib/i18n";
import type { Segment } from "../lib/segment";

/**
 * Everything about one group of people in the stats filters, next to
 * everyone. `query` is null while the filters are not ready. It takes the
 * group on top of the filters, so it calls the API itself instead of
 * useOrgStatsQuery.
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
                  query: { ...segment, ...statsQueryParams(query) },
                },
              },
            );
            if (error) throw new Error(t("failedLoadOrgStats"));
            return data;
          }
        : skipToken,
  });
}

import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { pushConfigKey } from "@/api/queryKeys";
import { useAuth } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";

/** Whether web push is on at the backend and whether this user may use it. */
export function usePushConfig() {
  const { t } = useLanguage();
  const { user } = useAuth();
  return useQuery({
    queryKey: pushConfigKey(user?.id ?? 0),
    queryFn: async () => {
      const { data, error } = await api.GET("/push/config");
      if (error || !data) throw new Error(t("failedLoadPushConfig"));
      return data;
    },
    enabled: !!user,
    staleTime: 5 * 60_000,
  });
}

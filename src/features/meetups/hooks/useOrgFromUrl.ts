import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useOrg } from "@/domain/session";

/**
 * Makes the org named by `?org=` the active one, then drops the parameter.
 * A sign-up alert links to `/meetups/<id>?tab=requests&org=<id>` and the
 * admin may be working in another org: without this the meetup would answer
 * as if it did not exist. An org the user is not in is ignored. Other
 * parameters (`tab`) stay.
 *
 * `switching` is true while the page should wait: the org is being switched,
 * or the org list is still loading (a site admin has none until it does).
 * The parameter is not touched during that time.
 */
export function useOrgFromUrl(): { switching: boolean } {
  const [params, setParams] = useSearchParams();
  const { orgs, activeOrg, setActiveOrg, isLoading } = useOrg();

  const wanted = params.get("org");
  const target = wanted ? orgs.find((o) => o.org_id === wanted) : undefined;
  const needsSwitch = !!target && activeOrg?.org_id !== target.org_id;

  useEffect(() => {
    if (!wanted || isLoading) return;
    if (target && needsSwitch) {
      setActiveOrg(target);
      return;
    }
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("org");
        return next;
      },
      { replace: true },
    );
  }, [wanted, isLoading, target, needsSwitch, setActiveOrg, setParams]);

  return { switching: !!wanted && (isLoading || needsSwitch) };
}

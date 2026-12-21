import { useEffect, useState } from "react";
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
  // One attempt per org: if the switch does not take, drop the parameter
  // instead of leaving the page on its skeleton for good.
  const [attempted, setAttempted] = useState<string | null>(null);
  const waitingForSwitch = needsSwitch && attempted !== wanted;

  useEffect(() => {
    if (!wanted || isLoading) return;
    if (target && waitingForSwitch) {
      // Recorded once per org, to stop retrying: state, so the render sees it.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAttempted(wanted);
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
  }, [wanted, isLoading, target, waitingForSwitch, setActiveOrg, setParams]);

  return { switching: !!wanted && (isLoading || waitingForSwitch) };
}

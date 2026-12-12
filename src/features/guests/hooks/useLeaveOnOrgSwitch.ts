import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

/**
 * A guest belongs to one org: after switching org, a page about one guest
 * would show a guest of the other one, so it goes back to the list. Going
 * from no org (a site admin's list still loading) to the first org is not a
 * switch.
 */
export function useLeaveOnOrgSwitch(orgId: string): void {
  const navigate = useNavigate();
  const firstOrgId = useRef("");
  useEffect(() => {
    if (!orgId) return;
    if (!firstOrgId.current) firstOrgId.current = orgId;
    else if (orgId !== firstOrgId.current) {
      navigate("/guests", { replace: true });
    }
  }, [orgId, navigate]);
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { orgPermissions, type OrgPermission } from "./permissions";
import { useAllOrganizations } from "./useAllOrganizations";

export type ActiveOrg = {
  org_id: string;
  org_name: string;
};

type OrgContextValue = {
  orgs: ActiveOrg[];
  activeOrg: ActiveOrg | null;
  setActiveOrg: (org: ActiveOrg) => void;
  isLoading: boolean;
};

const ORG_KEY = "active_org_id";

const OrgContext = createContext<OrgContextValue | null>(null);

export function OrgProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const isSiteAdmin = user?.role.name === "SITE_ADMIN";

  const { data: allOrgsData, isLoading: allOrgsLoading } = useAllOrganizations({
    enabled: !!user && isSiteAdmin,
  });

  const orgs: ActiveOrg[] = isSiteAdmin
    ? (allOrgsData?.organizations ?? []).map((o) => ({
        org_id: o.id,
        org_name: o.name,
      }))
    : (user?.org_memberships ?? []).map((m) => ({
        org_id: m.org_id,
        org_name: m.org_name,
      }));

  const [activeOrgId, setActiveOrgId] = useState<string | null>(() =>
    localStorage.getItem(ORG_KEY),
  );

  // Resolve to stored org if valid, otherwise fall back to first available.
  const activeOrg = useMemo(() => {
    if (orgs.length === 0) return null;
    return orgs.find((o) => o.org_id === activeOrgId) ?? orgs[0] ?? null;
  }, [orgs, activeOrgId]);

  // Keep localStorage in sync when the resolved org differs from stored ID.
  useEffect(() => {
    if (activeOrg && activeOrg.org_id !== localStorage.getItem(ORG_KEY)) {
      localStorage.setItem(ORG_KEY, activeOrg.org_id);
    }
  }, [activeOrg]);

  const setActiveOrg = useCallback((org: ActiveOrg) => {
    setActiveOrgId(org.org_id);
    localStorage.setItem(ORG_KEY, org.org_id);
  }, []);

  return (
    <OrgContext.Provider
      value={{
        orgs,
        activeOrg,
        setActiveOrg,
        isLoading: isSiteAdmin ? allOrgsLoading : false,
      }}
    >
      {children}
    </OrgContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOrg(): OrgContextValue {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error("useOrg must be used within <OrgProvider>");
  return ctx;
}

/**
 * The active org's id, or "" without one. Org-scoped hooks pair it with
 * `enabled: !!orgId`, as the pages already show no data without an org.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useActiveOrgId(): string {
  const { activeOrg } = useOrg();
  return activeOrg?.org_id ?? "";
}

/**
 * What the viewer may do in `orgId`, or in the active org without one: the
 * whole catalog for a site admin, their role's permissions for a member.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useOrgPermissions(orgId?: string): ReadonlySet<OrgPermission> {
  const { user } = useAuth();
  const { activeOrg } = useOrg();
  const id = orgId ?? activeOrg?.org_id;
  // A memo across the hook boundary: callers build row contexts from the
  // set, and a new set each render would re-render a 1000-guest list.
  return useMemo(() => orgPermissions(user, id), [user, id]);
}

/** Whether the viewer has `permission` in `orgId`, or in the active org. */
// eslint-disable-next-line react-refresh/only-export-components
export function useCan(permission: OrgPermission, orgId?: string): boolean {
  return useOrgPermissions(orgId).has(permission);
}

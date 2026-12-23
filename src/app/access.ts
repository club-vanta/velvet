import {
  useAuth,
  useOrgPermissions,
  type OrgPermission,
} from "@/domain/session";

/**
 * Who may open a route or see its nav item. The route table and the nav both
 * read it, so a link never points at a route the viewer cannot open.
 */
export type Access = "everyone" | "siteAdmin" | { permission: OrgPermission };

export type Viewer = {
  isSiteAdmin: boolean;
  /** What the viewer may do in the active organization. */
  permissions: ReadonlySet<OrgPermission>;
};

export function canAccess(access: Access, viewer: Viewer): boolean {
  if (access === "everyone") return true;
  if (access === "siteAdmin") return viewer.isSiteAdmin;
  return viewer.permissions.has(access.permission);
}

/** The signed-in viewer's access in the active organization. */
export function useViewer(): Viewer {
  const { user } = useAuth();
  const permissions = useOrgPermissions();
  return { isSiteAdmin: user?.role.name === "SITE_ADMIN", permissions };
}

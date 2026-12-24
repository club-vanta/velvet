import { useState, type ReactNode } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { useAuth, useOrgPermissions } from "@/domain/session";
import { useLanguage } from "@/lib/i18n";
import { useOrganization } from "./api/useOrganizations";
import { ApiTokensSection } from "./components/ApiTokensSection";
import { EditOrgDialog } from "./components/EditOrgDialog";
import { OrgHeader } from "./components/OrgHeader";
import { OrgItemNotFound } from "./components/OrgItemNotFound";
import { OrgSettingsMenu } from "./components/OrgSettingsMenu";
import { RolesSection } from "./components/RolesSection";
import { SubPageHeader } from "./components/SubPageHeader";
import { OrgMembersPage } from "./OrgMembersPage";

/**
 * The route element for /organizations/:orgId/*. React Router keeps it
 * mounted when only the id changes (back/forward, a link to another org),
 * so the page is keyed by the id: open dialogs and a typed search never
 * carry over to the next org.
 */
export function OrganizationDetailPage() {
  const { orgId = "" } = useParams<{ orgId: string }>();
  return <OrganizationDetail key={orgId} orgId={orgId} />;
}

function OrganizationDetail({ orgId }: { orgId: string }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const isSiteAdmin = user?.role.name === "SITE_ADMIN";
  // This org, which need not be the active one.
  const can = useOrgPermissions(orgId);
  const orgQ = useOrganization(orgId);
  const org = orgQ.data;
  // Without a permission the section's list would answer 403.
  const show = {
    members: can.has("members:manage"),
    roles: can.has("roles:manage"),
    tokens: can.has("api_tokens:manage"),
  };
  const menuPath = `/organizations/${orgId}`;

  /** A section's screen, or the "no access" line when the viewer lacks it. */
  function section(allowed: boolean, screen: () => ReactNode) {
    return allowed ? (
      screen()
    ) : (
      <div className="space-y-6">
        <SubPageHeader
          title={t("orgSettings")}
          backTo={menuPath}
          backLabel={t("backToOrgSettings")}
        />
        <OrgItemNotFound
          text={t("orgSectionNoAccess")}
          backTo={menuPath}
          backLabel={t("backToOrgSettings")}
        />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        index
        element={
          <div className="space-y-6">
            <OrgHeader
              org={org}
              isLoading={orgQ.isLoading}
              isError={orgQ.isError}
              onEdit={isSiteAdmin ? () => setEditOpen(true) : undefined}
            />
            {(show.members || show.roles || show.tokens) && (
              <OrgSettingsMenu orgId={orgId} show={show} />
            )}
            {isSiteAdmin && org && editOpen && (
              <EditOrgDialog org={org} onClose={() => setEditOpen(false)} />
            )}
          </div>
        }
      />
      <Route
        path="members"
        element={section(show.members, () => (
          <OrgMembersPage orgId={orgId} />
        ))}
      />
      {/* Until the role screens exist, both paths show the whole section. */}
      <Route
        path="roles/*"
        element={section(show.roles, () => (
          <div className="space-y-6">
            <SubPageHeader
              title={t("roles")}
              backTo={menuPath}
              backLabel={t("backToOrgSettings")}
            />
            <RolesSection orgId={orgId} />
          </div>
        ))}
      />
      {/* Without the permission the screen itself says so. */}
      <Route
        path="tokens"
        element={
          <div className="space-y-6">
            <SubPageHeader
              title={t("apiTokens")}
              backTo={menuPath}
              backLabel={t("backToOrgSettings")}
            />
            <ApiTokensSection orgId={orgId} canManage={show.tokens} />
          </div>
        }
      />
      {/* Until the token screens exist, they fall back to the list. */}
      <Route
        path="tokens/*"
        element={<Navigate to={`${menuPath}/tokens`} replace />}
      />
      <Route path="*" element={<Navigate to={menuPath} replace />} />
    </Routes>
  );
}

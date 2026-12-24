import { useLanguage } from "@/lib/i18n";
import { MembersSection } from "./components/MembersSection";
import { SubPageHeader } from "./components/SubPageHeader";

/** /organizations/:orgId/members */
export function OrgMembersPage({ orgId }: { orgId: string }) {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      <SubPageHeader
        title={t("orgMembers")}
        backTo={`/organizations/${orgId}`}
        backLabel={t("backToOrgSettings")}
      />
      <MembersSection orgId={orgId} />
    </div>
  );
}

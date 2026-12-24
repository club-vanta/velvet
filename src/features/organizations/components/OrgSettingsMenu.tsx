import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

type Section = "members" | "roles" | "tokens";

const SECTIONS: {
  key: Section;
  label: "orgMembers" | "roles" | "apiTokens";
}[] = [
  { key: "members", label: "orgMembers" },
  { key: "roles", label: "roles" },
  { key: "tokens", label: "apiTokens" },
];

/** The org's settings sections, one full-width row each, for what the viewer may open. */
export function OrgSettingsMenu({
  orgId,
  show,
}: {
  orgId: string;
  show: Record<Section, boolean>;
}) {
  const { t } = useLanguage();

  return (
    <nav aria-label={t("orgSettings")}>
      <ul className="divide-y rounded-md border">
        {SECTIONS.filter(({ key }) => show[key]).map(({ key, label }) => (
          <li key={key}>
            <Link
              to={`/organizations/${orgId}/${key}`}
              data-cy={`org-menu-${key}`}
              className="flex items-center justify-between gap-2 px-4 py-3 text-sm font-medium transition-colors outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t(label)}
              <ChevronRight
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

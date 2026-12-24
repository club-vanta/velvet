// The role screens' routes, for their component specs.
import { Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { Toaster } from "../../../src/components/ui/sonner";
import { OrgRolePage } from "../../../src/features/organizations/OrgRolePage";
import { OrgRolesPage } from "../../../src/features/organizations/OrgRolesPage";
import { ORG_ID } from "../../../src/tests/factories";

/** Both role routes at `path`, so links between them work as in the app. */
export function mountRoleRoutes(path: string, lang: "en" | "es" = "en") {
  toast.dismiss();
  cy.mount(
    <>
      <Routes>
        <Route
          path="/organizations/:orgId/roles"
          element={<OrgRolesPage orgId={ORG_ID} />}
        />
        <Route
          path="/organizations/:orgId/roles/:roleId"
          element={<OrgRolePage orgId={ORG_ID} />}
        />
      </Routes>
      <Toaster />
    </>,
    { as: "orgAdmin", path, lang },
  );
}

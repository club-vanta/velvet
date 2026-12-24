import { Link, Route, Routes } from "react-router-dom";
import {
  ORG_ID,
  makeAdminRole,
  makeOrg,
  makeOrgRole,
  makeOrgRoleList,
  makeStaffRole,
} from "@/tests/factories";
import type { Role, Schema } from "@/tests/factories";
import { OrganizationDetailPage } from "./OrganizationDetailPage";

const OTHER_ORG = makeOrg({ id: "org-2", name: "Nocturna", slug: "nocturna" });
const caja = makeOrgRole({ id: "role-caja", name: "Caja" });

function stubOrg(org: Schema<"OrgPublic">, roles: Schema<"OrgRolePublic">[]) {
  cy.stubApi("GET", "/organizations/{org_id}", {
    body: org,
    params: { org_id: org.id },
  });
  cy.stubApi("GET", "/organizations/{org_id}/roles", {
    body: makeOrgRoleList(roles),
    params: { org_id: org.id },
  }).as(`getRoles-${org.id}`);
}

/** The page at `path`, with a link that moves the same router to org-2. */
function mountAt(path: string, as: Role) {
  cy.mount(
    <Routes>
      <Route
        path="/organizations/:orgId/*"
        element={
          <>
            <OrganizationDetailPage />
            <Link to="/organizations/org-2/roles/role-caja" data-cy="to-org-2">
              Nocturna
            </Link>
          </>
        }
      />
    </Routes>,
    { as, path },
  );
}

describe("<OrganizationDetailPage />", () => {
  it("shows not found after switching org inside the app", () => {
    stubOrg(makeOrg(), [makeAdminRole(), makeStaffRole(), caja]);
    stubOrg(OTHER_ORG, [
      makeAdminRole({ id: "role-admin-2" }),
      makeStaffRole({ id: "role-staff-2" }),
    ]);
    mountAt(`/organizations/${ORG_ID}/roles/role-caja`, "siteAdmin");
    cy.wait("@getRoles-org-1");
    cy.getBySel("sub-page-title").should("have.text", "Caja");

    cy.getBySel("to-org-2").click();
    cy.wait("@getRoles-org-2");
    cy.getBySel("org-item-not-found")
      .should("contain.text", "This role does not exist.")
      .find("a")
      .should("have.attr", "href", "/organizations/org-2/roles");
    cy.getBySel("role-detail").should("not.exist");
    cy.getBySel("role-list-item-role-caja").should("not.exist");
  });

  it("says the viewer has no access to roles without roles:manage", () => {
    cy.stubApi("GET", "/organizations/{org_id}", {
      body: makeOrg(),
      params: { org_id: ORG_ID },
    });
    for (const path of ["roles", "roles/role-caja"]) {
      mountAt(`/organizations/${ORG_ID}/${path}`, "staff");
      cy.getBySel("org-item-not-found")
        .should("contain.text", "You do not have access to this section.")
        .find("a")
        .should("have.attr", "href", `/organizations/${ORG_ID}`);
      cy.getBySel("role-list").should("not.exist");
    }
  });
});

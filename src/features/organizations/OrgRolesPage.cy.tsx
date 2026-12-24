import { Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import {
  ORG_ID,
  makeAdminRole,
  makeOrgRole,
  makeOrgRoleList,
  makeStaffRole,
} from "@/tests/factories";
import type { Schema } from "@/tests/factories";
import { OrgRolePage } from "./OrgRolePage";
import { OrgRolesPage } from "./OrgRolesPage";

const caja = makeOrgRole({ id: "role-caja", name: "Caja", member_count: 1 });
const ROLES = [makeAdminRole(), makeStaffRole(), caja];
const listPath = `/organizations/${ORG_ID}/roles`;

function stubRoles(roles: Schema<"OrgRolePublic">[] = ROLES, delay?: number) {
  cy.stubApi("GET", "/organizations/{org_id}/roles", {
    body: makeOrgRoleList(roles),
    params: { org_id: ORG_ID },
    delay,
  }).as("getRoles");
}

function mountList() {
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
    { as: "orgAdmin", path: listPath },
  );
}

describe("<OrgRolesPage />", () => {
  it("lists every role with its member count, as links to its screen", () => {
    stubRoles();
    mountList();
    cy.getBySel("sub-page-title").should("have.text", "Roles");
    cy.getBySel("sub-page-back").should(
      "have.attr",
      "href",
      `/organizations/${ORG_ID}`,
    );
    cy.getBySel("role-list").find("a").should("have.length", 3);
    cy.getBySel("role-list-item-role-caja")
      .should("have.attr", "href", `${listPath}/role-caja`)
      .and("not.have.attr", "aria-current");
    cy.getBySel("role-list-item-role-staff").should(
      "contain.text",
      "2 members",
    );
    cy.getBySel("role-list-item-role-caja").should("contain.text", "1 member");
    cy.getBySel("role-detail").should("not.exist");
    cy.getBySel("role-list-item-role-caja").click();
    cy.getBySel("sub-page-title").should("have.text", "Caja");
  });

  it("navigates to the new role after creating it", () => {
    stubRoles();
    mountList();
    cy.wait("@getRoles");
    const created = makeOrgRole({ id: "role-new", name: "Barra" });
    cy.stubApi("POST", "/organizations/{org_id}/roles", {
      body: created,
      statusCode: 201,
      params: { org_id: ORG_ID },
    }).as("createRole");
    stubRoles([...ROLES, created]);

    cy.getBySel("role-new").click();
    cy.getByRole("textbox", { name: "Name" }).type("Barra{enter}");
    cy.wait("@createRole");
    cy.getBySel("role-create-dialog").should("not.exist");
    cy.getBySel("sub-page-title").should("have.text", "Barra");
    cy.getBySel("role-detail").should("be.visible");
  });

  it("says so when the organization has no roles", () => {
    stubRoles([]);
    mountList();
    cy.wait("@getRoles");
    cy.getBySel("roles-empty").should(
      "have.text",
      "This organization has no roles yet.",
    );
    cy.getBySel("role-list").should("not.exist");
    cy.getBySel("role-new").should("be.visible");
  });

  it("shows a skeleton while roles load", () => {
    stubRoles(ROLES, 300);
    mountList();
    cy.getBySel("roles-loading").should("be.visible");
    cy.getBySel("roles-empty").should("not.exist");
    cy.getBySel("role-new").should("not.exist");
    cy.wait("@getRoles");
    cy.getBySel("roles-loading").should("not.exist");
    cy.getBySel("role-list-item-role-admin").should("be.visible");
  });

  it("retries after a load error", () => {
    cy.stubApiError("GET", "/organizations/{org_id}/roles", {
      statusCode: 500,
    }).as("getRoles");
    mountList();
    cy.wait("@getRoles");
    cy.getBySel("roles-error").should(
      "contain.text",
      "Failed to load the roles",
    );
    cy.getBySel("role-new").should("not.exist");
    cy.getBySel("roles-empty").should("not.exist");
    stubRoles(ROLES, 300);
    cy.getBySel("roles-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).click(),
    );
    cy.getBySel("roles-loading").should("be.visible");
    cy.wait("@getRoles");
    cy.getBySel("role-list-item-role-admin").should("be.visible");
  });

  it("has no accessibility violations on a phone", () => {
    cy.viewport(375, 812);
    stubRoles();
    mountList();
    cy.getBySel("role-list-item-role-caja").should("be.visible");
    cy.checkA11yAA();
  });
});

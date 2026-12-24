import {
  ORG_ID,
  makeAdminRole,
  makeOrgRole,
  makeOrgRoleList,
  makeStaffRole,
} from "@/tests/factories";
import type { Schema } from "@/tests/factories";
import { mountRoleRoutes } from "../../../cypress/support/components/roleRoutes";
import { stubOrgRoles } from "../../../cypress/support/routes/organizations";

const caja = makeOrgRole({
  id: "role-caja",
  name: "Caja",
  permissions: ["door:checkin"],
});
const ROLES = [makeAdminRole(), makeStaffRole(), caja];
const rolePath = (roleId: string) => `/organizations/${ORG_ID}/roles/${roleId}`;

function stubRoles(roles: Schema<"OrgRolePublic">[] = ROLES, delay?: number) {
  stubOrgRoles(makeOrgRoleList(roles), { delay });
}

function mountRole(roleId: string, lang: "en" | "es" = "en") {
  mountRoleRoutes(rolePath(roleId), lang);
}

const permission = (key: string) => cy.getBySel(`role-permission-${key}`);
const toggle = (key: string) =>
  permission(key).findBySel("role-permission-switch").click();
const isOn = (key: string, on = true) =>
  permission(key)
    .findBySel("role-permission-switch")
    .should("have.attr", "aria-checked", String(on));
const title = (text: string) =>
  cy.getBySel("sub-page-title").should("have.text", text);

function pickInList(roleId: string) {
  cy.getBySel(`role-list-item-${roleId}`).click();
}

describe("<OrgRolePage />", () => {
  beforeEach(() => cy.viewport(1280, 800));

  it("shows only the all-permissions line for Admin", () => {
    stubRoles();
    mountRole("role-admin");
    cy.wait("@getRoles");
    title("Admin");
    cy.getBySel("role-admin-note").should(
      "have.text",
      "The Admin role always has every permission.",
    );
    cy.getBySel("role-permission-switch").should("not.exist");
    cy.getBySel("role-delete").should("not.exist");
  });

  it("links every role in the list and marks the open one", () => {
    stubRoles();
    mountRole("role-caja");
    cy.getBySel("role-list-item-role-staff").should(
      "have.attr",
      "href",
      rolePath("role-staff"),
    );
    cy.getBySel("role-list-item-role-caja").should(
      "have.attr",
      "aria-current",
      "page",
    );
    cy.getBySel("role-list-item-role-staff").should(
      "not.have.attr",
      "aria-current",
    );
    cy.getBySel("sub-page-back").should(
      "have.attr",
      "href",
      `/organizations/${ORG_ID}/roles`,
    );
  });

  it("locks the Admin-only permissions on Staff and says why", () => {
    stubRoles();
    mountRole("role-staff");
    for (const key of ["api_tokens:manage", "members:manage", "roles:manage"]) {
      isOn(key, false);
      permission(key)
        .findBySel("role-permission-switch")
        .should("have.attr", "aria-disabled", "true");
      permission(key)
        .findBySel("role-permission-hint")
        .should("have.text", "Admin only");
    }
    isOn("door:checkin");
    cy.getBySel("role-delete").should("not.exist");
  });

  it("turns on what a permission needs and turns off what needs it, saying so", () => {
    stubRoles();
    mountRole("role-caja");

    toggle("registrations:review");
    isOn("registrations:review");
    isOn("guests:contact");
    permission("registrations:review")
      .findBySel("role-permission-note")
      .should(
        "have.text",
        "Also turned on Contact details, which this permission needs.",
      );

    toggle("guests:merge");
    toggle("guests:contact");
    isOn("guests:contact", false);
    isOn("registrations:review", false);
    isOn("guests:merge", false);
    permission("guests:contact")
      .findBySel("role-permission-note")
      .should(
        "have.text",
        "Also turned off Merge guests and Review sign-up requests, which need this permission.",
      );
    permission("registrations:review")
      .findBySel("role-permission-note")
      .should("have.text", "");
  });

  it("saves the whole list in catalog order, then hides the bar", () => {
    stubRoles();
    mountRole("role-caja");
    cy.getBySel("role-unsaved-bar").should("not.exist");

    toggle("stats:view");
    toggle("door:guest_type");
    cy.getBySel("role-unsaved-bar").should(
      "contain.text",
      "You have unsaved changes",
    );
    const saved = makeOrgRole({
      ...caja,
      permissions: [
        "door:checkin",
        "door:guest_type",
        "payments:manage",
        "stats:view",
      ],
    });
    cy.stubApi("PATCH", "/organizations/{org_id}/roles/{role_id}", {
      body: saved,
      params: { org_id: ORG_ID, role_id: "role-caja" },
      delay: 200,
    }).as("saveRole");
    stubRoles([makeAdminRole(), makeStaffRole(), saved]);
    cy.getBySel("role-save").click();
    cy.getBySel("role-save").should("have.text", "Saving…").and("be.disabled");

    cy.wait("@saveRole")
      .its("request.body")
      .should("deep.equal", {
        permissions: [
          "door:checkin",
          "door:guest_type",
          "payments:manage",
          "stats:view",
        ],
      });
    cy.contains("[data-sonner-toast]", "Role saved").should("be.visible");
    cy.getBySel("role-unsaved-bar").should("not.exist");
    isOn("stats:view");
    isOn("payments:manage");
  });

  it("puts the switches back on Discard, and hides the bar when undone by hand", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");
    cy.getBySel("role-discard").click();
    isOn("stats:view", false);
    cy.getBySel("role-unsaved-bar").should("not.exist");

    toggle("stats:view");
    toggle("stats:view");
    cy.getBySel("role-unsaved-bar").should("not.exist");
  });

  it("takes fresh permissions from a refetch when nothing is unsaved", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");
    toggle("stats:view");
    stubRoles([
      makeAdminRole(),
      makeStaffRole(),
      { ...caja, permissions: ["door:checkin", "guests:ban"] },
    ]);
    // What TanStack Query listens to for a refetch on focus.
    cy.window().then((win) => win.dispatchEvent(new Event("visibilitychange")));
    cy.wait("@getRoles");
    isOn("guests:ban");
    cy.getBySel("role-unsaved-bar").should("not.exist");
  });

  it("makes the browser ask before a reload only while there are changes", () => {
    stubRoles();
    mountRole("role-caja");
    const unload = (win: Window) => {
      const e = new Event("beforeunload", { cancelable: true });
      win.dispatchEvent(e);
      return e.defaultPrevented;
    };
    isOn("stats:view", false);
    cy.window().then((win) => expect(unload(win)).to.equal(false));
    toggle("stats:view");
    cy.window().then((win) => expect(unload(win)).to.equal(true));
    cy.getBySel("role-discard").click();
    cy.window().then((win) => expect(unload(win)).to.equal(false));
  });

  it("shows the backend's refusal and keeps the changes", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");
    cy.stubApiError("PATCH", "/organizations/{org_id}/roles/{role_id}", {
      statusCode: 422,
      detail: "Cannot save role 'Caja': guests:merge needs guests:contact.",
    }).as("saveRole");
    cy.getBySel("role-save").click();
    cy.wait("@saveRole");
    cy.contains(
      "[data-sonner-toast]",
      "Cannot save role 'Caja': guests:merge needs guests:contact.",
    ).should("have.attr", "data-type", "error");
    isOn("stats:view");
    cy.getBySel("role-unsaved-bar").should("be.visible");
  });

  it("asks before another role drops unsaved changes", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");

    pickInList("role-staff");
    cy.getBySel("role-discard-dialog")
      .should("contain.text", "Discard the changes to Caja?")
      .within(() => cy.getBySel("dialog-cancel").click());
    title("Caja");
    isOn("stats:view");
    cy.getBySel("role-unsaved-bar").should("be.visible");
  });

  it("does not bring back discarded changes", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");

    pickInList("role-staff");
    cy.getBySel("role-discard-dialog").findBySel("dialog-confirm").click();
    title("Staff");
    cy.getBySel("role-unsaved-bar").should("not.exist");

    pickInList("role-caja");
    title("Caja");
    isOn("stats:view", false);
    cy.getBySel("role-unsaved-bar").should("not.exist");
  });

  it("asks before a new role drops unsaved changes", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");
    cy.getBySel("role-new").click();
    cy.getBySel("role-create-dialog").should("not.exist");
    cy.getBySel("role-discard-dialog").findBySel("dialog-confirm").click();
    cy.getBySel("role-create-dialog").should("be.visible");
    cy.getBySel("role-unsaved-bar").should("not.exist");
  });

  it("navigates to the new role after creating it", () => {
    stubRoles();
    mountRole("role-caja");
    cy.wait("@getRoles");
    const created = makeOrgRole({ id: "role-new", name: "Barra" });
    cy.stubApi("POST", "/organizations/{org_id}/roles", {
      body: created,
      statusCode: 201,
      params: { org_id: ORG_ID },
    }).as("createRole");
    stubRoles([...ROLES, created]);

    cy.getBySel("role-new").click();
    cy.getBySel("role-create-submit").should("be.disabled");
    cy.getByRole("textbox", { name: "Name" }).type("  Barra {enter}");
    cy.wait("@createRole")
      .its("request.body")
      .should("deep.equal", { name: "Barra", permissions: [] });
    cy.contains("[data-sonner-toast]", "Role created").should("be.visible");
    cy.getBySel("role-create-dialog").should("not.exist");
    title("Barra");
    cy.getBySel("role-list-item-role-new").should(
      "have.attr",
      "aria-current",
      "page",
    );
  });

  it("will not delete a role that members have, and says what to do", () => {
    stubRoles([makeAdminRole(), makeStaffRole(), { ...caja, member_count: 3 }]);
    mountRole("role-caja");
    cy.getBySel("role-delete").should("be.disabled");
    cy.getBySel("role-delete-reason").should(
      "have.text",
      "Give its 3 members another role first.",
    );
    cy.getBySel("role-delete-reason")
      .invoke("attr", "id")
      .then((id) =>
        cy.getBySel("role-delete").should("have.attr", "aria-describedby", id),
      );
  });

  it("goes back to the list after deleting a role with unsaved changes", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");
    cy.stubApi("DELETE", "/organizations/{org_id}/roles/{role_id}", {
      body: undefined,
      statusCode: 204,
      params: { org_id: ORG_ID, role_id: "role-caja" },
    }).as("deleteRole");
    stubRoles([makeAdminRole(), makeStaffRole()]);

    cy.getBySel("role-delete").click();
    cy.getBySel("role-delete-dialog").should("contain.text", "Delete Caja?");
    cy.getBySel("role-delete-dialog").findBySel("dialog-confirm").click();
    cy.wait("@deleteRole");
    cy.contains("[data-sonner-toast]", "Role deleted").should("be.visible");
    cy.getBySel("role-discard-dialog").should("not.exist");
    title("Roles");
    cy.getBySel("role-detail").should("not.exist");
    cy.getBySel("role-list-item-role-caja").should("not.exist");
    cy.getBySel("role-list-item-role-staff").should("be.visible");
  });

  it("shows not found for an unknown role id", () => {
    stubRoles();
    mountRole("role-gone");
    cy.wait("@getRoles");
    cy.getBySel("org-item-not-found")
      .should("contain.text", "This role does not exist.")
      .find("a")
      .should("have.attr", "href", `/organizations/${ORG_ID}/roles`)
      .and("have.text", "Back to roles");
    cy.getBySel("role-detail").should("not.exist");
  });

  it("shows a skeleton, not 'not found', while roles load", () => {
    stubRoles(ROLES, 300);
    mountRole("role-caja");
    cy.getBySel("roles-loading").should("be.visible");
    cy.getBySel("org-item-not-found").should("not.exist");
    cy.wait("@getRoles");
    cy.getBySel("roles-loading").should("not.exist");
    title("Caja");
  });

  it("retries after a load error", () => {
    cy.stubApiError("GET", "/organizations/{org_id}/roles", {
      statusCode: 500,
    }).as("getRoles");
    mountRole("role-caja");
    cy.wait("@getRoles");
    cy.getBySel("roles-error").should(
      "contain.text",
      "Failed to load the roles",
    );
    cy.getBySel("org-item-not-found").should("not.exist");
    stubRoles(ROLES, 300);
    cy.getBySel("roles-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).click(),
    );
    cy.getBySel("roles-loading").should("be.visible");
    cy.wait("@getRoles");
    title("Caja");
  });

  it("keeps the roles under the error when a refetch fails, and Retry waits for it", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("stats:view");
    cy.stubApi("PATCH", "/organizations/{org_id}/roles/{role_id}", {
      body: makeOrgRole({
        ...caja,
        permissions: ["door:checkin", "stats:view"],
      }),
      params: { org_id: ORG_ID, role_id: "role-caja" },
    }).as("saveRole");
    cy.stubApiError("GET", "/organizations/{org_id}/roles", {
      statusCode: 500,
    }).as("refetch");
    cy.getBySel("role-save").click();
    cy.wait("@saveRole");
    cy.wait("@refetch");
    cy.getBySel("roles-error").should("be.visible");
    title("Caja");
    isOn("stats:view");
    cy.getBySel("sub-page-back").click();
    // The list refetches its stale data on mount, and fails again.
    cy.wait("@refetch");
    cy.getBySel("roles-error").should("be.visible");
    cy.getBySel("role-list-item-role-caja").should("be.visible");
    cy.getBySel("role-new").should("be.visible");
    stubRoles(ROLES, 800);
    cy.getBySel("roles-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).should("be.enabled").click(),
    );
    cy.getBySel("roles-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).should("be.disabled"),
    );
    cy.wait("@getRoles");
    cy.getBySel("roles-error").should("not.exist");
    cy.getBySel("role-list-item-role-caja").should("be.visible");
  });

  it("speaks Spanish", () => {
    stubRoles();
    mountRole("role-admin", "es");
    cy.getBySel("role-admin-note").should(
      "have.text",
      "El rol Admin siempre tiene todos los permisos.",
    );
    pickInList("role-staff");
    permission("roles:manage")
      .findBySel("role-permission-hint")
      .should("have.text", "Solo para Admin");
    pickInList("role-caja");
    toggle("guests:merge");
    permission("guests:merge")
      .findBySel("role-permission-note")
      .should(
        "have.text",
        "También se prendió Datos de contacto, que este permiso necesita.",
      );
    cy.getBySel("role-unsaved-bar").should(
      "contain.text",
      "Tenés cambios sin guardar",
    );
  });

  context("on a phone", () => {
    beforeEach(() => cy.viewport(375, 812));

    it("shows only the role, with the bar above the bottom nav", () => {
      stubRoles();
      mountRole("role-caja");
      title("Caja");
      cy.getBySel("role-list").should("not.be.visible");
      cy.getBySel("role-new").should("not.be.visible");
      toggle("stats:view");
      cy.getBySel("role-unsaved-bar").should("be.visible");
      cy.checkA11yAA();
    });
  });

  it("has no accessibility violations", () => {
    stubRoles();
    mountRole("role-caja");
    toggle("registrations:review");
    cy.getBySel("role-unsaved-bar").should("be.visible");
    cy.checkA11yAA();
  });
});

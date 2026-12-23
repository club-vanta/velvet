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
import { RolesSection } from "./RolesSection";

const caja = makeOrgRole({
  id: "role-caja",
  name: "Caja",
  permissions: ["door:checkin"],
});
const ROLES = [makeAdminRole(), makeStaffRole(), caja];

function stubRoles(roles: Schema<"OrgRolePublic">[] = ROLES, delay?: number) {
  cy.stubApi("GET", "/organizations/{org_id}/roles", {
    body: makeOrgRoleList(roles),
    params: { org_id: ORG_ID },
    delay,
  }).as("getRoles");
}

function mountSection() {
  toast.dismiss();
  cy.mount(
    <>
      <RolesSection orgId={ORG_ID} />
      <Toaster />
    </>,
    { as: "orgAdmin" },
  );
}

const permission = (key: string) => cy.getBySel(`role-permission-${key}`);
const toggle = (key: string) =>
  permission(key).findBySel("role-permission-switch").click();
const isOn = (key: string, on = true) =>
  permission(key)
    .findBySel("role-permission-switch")
    .should("have.attr", "aria-checked", String(on));

function pickInList(roleId: string) {
  cy.getBySel(`role-list-item-${roleId}`).click();
}

describe("<RolesSection />", () => {
  beforeEach(() => cy.viewport(1280, 800));

  it("shows Admin with every permission on and locked", () => {
    stubRoles();
    mountSection();
    cy.wait("@getRoles");
    cy.getBySel("role-detail-name").should("have.text", "Admin");
    cy.getBySel("role-admin-note").should(
      "have.text",
      "The Admin role always has every permission.",
    );
    cy.getBySel("role-permission-switch").should("have.length", 15);
    cy.getBySel("role-permission-switch").each(($s) => {
      expect($s).to.have.attr("aria-checked", "true");
      expect($s).to.have.attr("aria-disabled", "true");
    });
    cy.getBySel("role-delete").should("not.exist");
  });

  it("locks the Admin-only permissions on Staff and says why", () => {
    stubRoles();
    mountSection();
    pickInList("role-staff");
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
    mountSection();
    pickInList("role-caja");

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
    mountSection();
    pickInList("role-caja");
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
    mountSection();
    pickInList("role-caja");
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
    mountSection();
    pickInList("role-caja");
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
    mountSection();
    pickInList("role-caja");
    const unload = (win: Window) => {
      const e = new Event("beforeunload", { cancelable: true });
      win.dispatchEvent(e);
      return e.defaultPrevented;
    };
    cy.window().then((win) => expect(unload(win)).to.equal(false));
    toggle("stats:view");
    cy.window().then((win) => expect(unload(win)).to.equal(true));
    cy.getBySel("role-discard").click();
    cy.window().then((win) => expect(unload(win)).to.equal(false));
  });

  it("asks before a new role drops unsaved changes", () => {
    stubRoles();
    mountSection();
    pickInList("role-caja");
    toggle("stats:view");
    cy.getBySel("role-new").click();
    cy.getBySel("role-create-dialog").should("not.exist");
    cy.getBySel("role-discard-dialog").findBySel("dialog-confirm").click();
    cy.getBySel("role-create-dialog").should("be.visible");
    cy.getBySel("role-unsaved-bar").should("not.exist");
  });

  it("shows the backend's refusal and keeps the changes", () => {
    stubRoles();
    mountSection();
    pickInList("role-caja");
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
    mountSection();
    pickInList("role-caja");
    toggle("stats:view");

    pickInList("role-staff");
    cy.getBySel("role-discard-dialog")
      .should("contain.text", "Discard the changes to Caja?")
      .within(() => cy.getBySel("dialog-cancel").click());
    cy.getBySel("role-detail-name").should("have.text", "Caja");
    isOn("stats:view");

    pickInList("role-staff");
    cy.getBySel("role-discard-dialog").findBySel("dialog-confirm").click();
    cy.getBySel("role-detail-name").should("have.text", "Staff");
    cy.getBySel("role-unsaved-bar").should("not.exist");
    pickInList("role-caja");
    isOn("stats:view", false);
  });

  it("creates a role and opens it", () => {
    stubRoles();
    mountSection();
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
    cy.getBySel("role-detail-name").should("have.text", "Barra");
    cy.getBySel("role-list-item-role-new").should(
      "have.attr",
      "aria-current",
      "true",
    );
  });

  it("will not delete a role that members have, and says what to do", () => {
    stubRoles([makeAdminRole(), makeStaffRole(), { ...caja, member_count: 3 }]);
    mountSection();
    pickInList("role-caja");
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

  it("deletes a role nobody has after confirming, and goes back to Admin", () => {
    stubRoles();
    mountSection();
    pickInList("role-caja");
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
    cy.getBySel("role-list-item-role-caja").should("not.exist");
    cy.getBySel("role-detail-name").should("have.text", "Admin");
  });

  it("shows placeholders while loading and a retry when it fails", () => {
    cy.stubApiError("GET", "/organizations/{org_id}/roles", {
      statusCode: 500,
    }).as("getRoles");
    mountSection();
    cy.wait("@getRoles");
    cy.getBySel("roles-error").should(
      "contain.text",
      "Failed to load the roles",
    );
    cy.getBySel("role-new").should("not.exist");
    stubRoles(ROLES, 300);
    cy.getBySel("roles-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).click(),
    );
    cy.getBySel("roles-loading").should("be.visible");
    cy.wait("@getRoles");
    cy.getBySel("roles-loading").should("not.exist");
    cy.getBySel("role-detail-name").should("have.text", "Admin");
  });

  it("speaks Spanish", () => {
    stubRoles();
    toast.dismiss();
    cy.mount(<RolesSection orgId={ORG_ID} />, { as: "orgAdmin", lang: "es" });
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

    it("picks the role from a menu above its permissions", () => {
      stubRoles();
      mountSection();
      cy.getBySel("role-list").should("not.be.visible");
      cy.getBySel("role-picker-value").should("have.text", "Admin");
      cy.getByRole("combobox", { name: "Roles", native: false }).click();
      cy.getByRole("option", { name: "Caja", native: false }).click();
      cy.getBySel("role-detail-name").should("have.text", "Caja");
      toggle("stats:view");
      cy.getBySel("role-unsaved-bar").should("be.visible");
      cy.checkA11yAA();
    });
  });

  it("has no accessibility violations", () => {
    stubRoles();
    mountSection();
    pickInList("role-caja");
    toggle("registrations:review");
    cy.getBySel("role-unsaved-bar").should("be.visible");
    cy.checkA11yAA();
  });
});

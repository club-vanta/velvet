import {
  MEMBERS,
  VANTA,
  stubMembers,
  stubOrgRoles,
  stubOrganizationDetail,
} from "../../support/routes/organizations";
import {
  makeAdminRole,
  makeOrgMember,
  makeOrgRole,
  makeOrgRoleList,
  makeStaffRole,
} from "../../../src/tests/factories";

const [owner, luz, mar] = MEMBERS;
const caja = makeOrgRole({ id: "role-caja", name: "Caja" });

const toggle = (key: string) =>
  cy
    .getBySel(`role-permission-${key}`)
    .findBySel("role-permission-switch")
    .click();

describe("Organization roles", () => {
  context("as the org admin", () => {
    beforeEach(() => {
      cy.loginAs("orgAdmin");
      stubOrganizationDetail();
      cy.visit(`/organizations/${VANTA.id}/roles`);
      cy.wait("@getRoles");
    });

    it("creates a role, gives it permissions and assigns it to a member", () => {
      cy.stubApi("POST", "/organizations/{org_id}/roles", {
        body: caja,
        statusCode: 201,
        params: { org_id: VANTA.id },
      }).as("createRole");
      stubOrgRoles(makeOrgRoleList([makeAdminRole(), makeStaffRole(), caja]), {
        orgId: VANTA.id,
      });
      cy.getBySel("role-new").click();
      cy.getByRole("textbox", { name: "Name" }).type("Caja");
      cy.getBySel("role-create-submit").click();
      cy.wait(["@createRole", "@getRoles"]);
      cy.location("pathname").should(
        "eq",
        `/organizations/${VANTA.id}/roles/${caja.id}`,
      );
      cy.getBySel("sub-page-title").should("have.text", "Caja");

      toggle("door:checkin");
      toggle("door:guest_type");
      cy.getBySel("role-permission-door:guest_type")
        .findBySel("role-permission-note")
        .should(
          "have.text",
          "Also turned on Payments, which this permission needs.",
        );
      const saved = {
        ...caja,
        permissions: [
          "door:checkin",
          "door:guest_type",
          "payments:manage",
        ] as const,
      };
      cy.stubApi("PATCH", "/organizations/{org_id}/roles/{role_id}", {
        body: { ...saved, permissions: [...saved.permissions] },
        params: { org_id: VANTA.id, role_id: caja.id },
      }).as("saveRole");
      cy.getBySel("role-save").click();
      cy.wait("@saveRole")
        .its("request.body")
        .should("deep.equal", {
          permissions: ["door:checkin", "door:guest_type", "payments:manage"],
        });
      cy.getBySel("role-unsaved-bar").should("not.exist");

      const luzCaja = makeOrgMember({
        ...luz,
        role_id: caja.id,
        role_name: "Caja",
        role_system_key: null,
      });
      cy.stubApi("PATCH", "/organizations/{org_id}/members/{user_id}", {
        body: luzCaja,
        params: { org_id: VANTA.id, user_id: String(luz.user_id) },
      }).as("setRole");
      // The members screen is two steps back, through the role list and the menu.
      cy.getBySel("sub-page-back").click();
      cy.getBySel("sub-page-back").click();
      cy.getBySel("org-menu-members").click();
      cy.wait("@getMembers");
      stubMembers([owner, luzCaja, mar]);
      cy.getByRole("combobox", { name: "Role of luz", native: false }).click();
      cy.getByRole("option", { name: "Caja", native: false }).click();
      cy.wait("@setRole")
        .its("request.body")
        .should("deep.equal", { role_id: caja.id });
      cy.wait("@getMembers");
      cy.getBySel(`org-member-row-${luz.user_id}`)
        .findBySel("org-member-role-value")
        .should("have.text", "Caja");
    });

    it("asks before leaving the page with unsaved changes", () => {
      cy.getBySel("role-list-item-role-staff").click();
      toggle("stats:view");
      cy.getBySel("shell-sidebar").contains("a", "Organizations").click();
      cy.getBySel("role-discard-dialog").should("be.visible");
      cy.getBySel("role-discard-dialog").findBySel("dialog-cancel").click();
      cy.location("pathname").should(
        "eq",
        `/organizations/${VANTA.id}/roles/role-staff`,
      );
      cy.getBySel("role-unsaved-bar").should("be.visible");

      cy.getBySel("shell-sidebar").contains("a", "Organizations").click();
      cy.getBySel("role-discard-dialog").findBySel("dialog-confirm").click();
      cy.location("pathname").should("eq", "/organizations");
    });
  });

  context("on a phone", () => {
    beforeEach(() => {
      cy.viewport(375, 812);
      cy.loginAs("orgAdmin");
      stubOrganizationDetail();
      cy.visit(`/organizations/${VANTA.id}`);
    });

    it("opens a role from the menu, asks before going back, and saves", () => {
      cy.getBySel("org-menu-roles").click();
      cy.wait("@getRoles");
      cy.getBySel("role-list-item-role-staff").click();
      cy.location("pathname").should(
        "eq",
        `/organizations/${VANTA.id}/roles/role-staff`,
      );
      cy.getBySel("sub-page-title").should("have.text", "Staff");
      toggle("stats:view");

      cy.getBySel("sub-page-back").click();
      cy.getBySel("role-discard-dialog")
        .should("contain.text", "Discard the changes to Staff?")
        .findBySel("dialog-cancel")
        .click();
      cy.location("pathname").should(
        "eq",
        `/organizations/${VANTA.id}/roles/role-staff`,
      );

      const staff = makeStaffRole();
      cy.stubApi("PATCH", "/organizations/{org_id}/roles/{role_id}", {
        body: makeStaffRole({
          permissions: [...staff.permissions, "stats:view"],
        }),
        params: { org_id: VANTA.id, role_id: staff.id },
      }).as("saveRole");
      cy.getBySel("role-save").click();
      cy.wait("@saveRole");
      cy.getBySel("role-unsaved-bar").should("not.exist");
      cy.getBySel("sub-page-back").click();
      cy.getBySel("role-discard-dialog").should("not.exist");
      cy.location("pathname").should("eq", `/organizations/${VANTA.id}/roles`);
    });
  });

  it("shows why the org's last admin cannot become staff", () => {
    // A site admin is not a member, so the only admin's row is not locked.
    const detail =
      "Cannot change the role of 'owner': they are the last admin of organization org-1. Give the ADMIN role to another member first.";
    cy.loginAs("siteAdmin");
    stubOrganizationDetail(VANTA, [owner, luz]);
    cy.stubApiError("PATCH", "/organizations/{org_id}/members/{user_id}", {
      statusCode: 409,
      detail,
    }).as("setRole");
    cy.visit(`/organizations/${VANTA.id}/members`);
    cy.wait(["@getMembers", "@getRoles"]);

    cy.getByRole("combobox", { name: "Role of owner", native: false }).click();
    cy.getByRole("option", { name: "Staff", native: false }).click();
    cy.wait("@setRole");
    cy.contains("[data-sonner-toast]", detail).should(
      "have.attr",
      "data-type",
      "error",
    );
    cy.getBySel(`org-member-row-${owner.user_id}`)
      .findBySel("org-member-role-value")
      .should("have.text", "Admin");
  });
});

import { OrgSettingsMenu } from "./OrgSettingsMenu";

describe("<OrgSettingsMenu />", () => {
  it("links to every section the viewer may open", () => {
    cy.mount(
      <OrgSettingsMenu
        orgId="org-1"
        show={{ members: true, roles: true, tokens: true }}
      />,
    );
    cy.getBySel("org-menu-members")
      .should("have.attr", "href", "/organizations/org-1/members")
      .and("contain.text", "Members");
    cy.getBySel("org-menu-roles")
      .should("have.attr", "href", "/organizations/org-1/roles")
      .and("contain.text", "Roles");
    cy.getBySel("org-menu-tokens")
      .should("have.attr", "href", "/organizations/org-1/tokens")
      .and("contain.text", "API tokens");
    cy.checkA11yAA();
  });

  it("shows only the Members row without the other permissions", () => {
    cy.mount(
      <OrgSettingsMenu
        orgId="org-1"
        show={{ members: true, roles: false, tokens: false }}
      />,
    );
    cy.getBySel("org-menu-members").should("be.visible");
    cy.getBySel("org-menu-roles").should("not.exist");
    cy.getBySel("org-menu-tokens").should("not.exist");
  });

  it("rings the row that has keyboard focus", () => {
    cy.mount(
      <OrgSettingsMenu
        orgId="org-1"
        show={{ members: true, roles: true, tokens: true }}
      />,
    );
    cy.getBySel("org-menu-members").should("have.css", "box-shadow", "none");
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.getBySel("org-menu-members")
      .should("have.focus")
      .and("not.have.css", "box-shadow", "none");
  });
});

import { AdminOnlyValue } from "./AdminOnlyValue";

describe("<AdminOnlyValue />", () => {
  it("says the value is for admins", () => {
    cy.mount(<AdminOnlyValue />);
    cy.getBySel("admin-only").should("have.text", "Only visible to admins");
  });

  it("says it in Spanish too", () => {
    cy.mount(<AdminOnlyValue />, { lang: "es" });
    cy.getBySel("admin-only").should("have.text", "Solo visible para admins");
  });

  it("has no accessibility violations", () => {
    cy.mount(<AdminOnlyValue />);
    cy.checkA11yAA();
  });
});

import { RestrictedValue } from "./RestrictedValue";

describe("<RestrictedValue />", () => {
  it("says the value is hidden, and why to a screen reader and on hover", () => {
    cy.mount(<RestrictedValue />);
    cy.getBySel("restricted-value")
      .should("have.text", "Hidden: Your role cannot see contact details")
      .and("have.attr", "title", "Your role cannot see contact details");
  });

  it("says it in Spanish too", () => {
    cy.mount(<RestrictedValue />, { lang: "es" });
    cy.getBySel("restricted-value").should(
      "have.text",
      "Oculto: Tu rol no tiene permiso para ver datos de contacto",
    );
  });

  it("has no accessibility violations", () => {
    cy.mount(<RestrictedValue />);
    cy.checkA11yAA();
  });
});

import { UnsavedChangesBar } from "./UnsavedChangesBar";

describe("<UnsavedChangesBar />", () => {
  it("says the roles' line by default and saves", () => {
    const onSave = cy.stub().as("save");
    cy.mount(
      <UnsavedChangesBar saving={false} onSave={onSave} onDiscard={() => {}} />,
    );
    cy.getBySel("role-unsaved-bar").should(
      "contain.text",
      "You have unsaved changes",
    );
    cy.getBySel("unsaved-bar-blocked-reason").should("not.exist");
    cy.getBySel("role-save").click();
    cy.get("@save").should("have.been.calledOnce");
  });

  it("turns Save off and points it at the reason while blocked", () => {
    cy.mount(
      <UnsavedChangesBar
        saving={false}
        onSave={() => {}}
        onDiscard={() => {}}
        label="Unsaved token"
        cy="token-unsaved-bar"
        blockedReason={{ id: "why", text: "Pick a permission first." }}
      />,
    );
    cy.getBySel("token-unsaved-bar").should("contain.text", "Unsaved token");
    cy.getBySel("unsaved-bar-blocked-reason")
      .should("have.text", "Pick a permission first.")
      .and("have.attr", "id", "why");
    cy.getBySel("role-save")
      .should("be.disabled")
      .and("have.attr", "aria-describedby", "why");
    cy.getBySel("role-discard").should("be.enabled");
  });
});

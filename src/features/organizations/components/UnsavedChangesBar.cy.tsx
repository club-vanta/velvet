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
        cyPrefix="token"
        blockedReason={{ id: "why", text: "Pick a permission first." }}
      />,
    );
    cy.getBySel("token-unsaved-bar").should("contain.text", "Unsaved token");
    cy.getBySel("unsaved-bar-blocked-reason")
      .should("have.text", "Pick a permission first.")
      .and("have.attr", "id", "why");
    cy.getBySel("token-save")
      .should("be.disabled")
      .and("have.attr", "aria-describedby", "why");
    cy.getBySel("token-discard").should("be.enabled");
  });

  it("leaves room for itself at the end of the screen, however tall", () => {
    cy.viewport(375, 812);
    cy.mount(
      // The Shell's <main> on a phone ends 5rem above the window's bottom.
      <div style={{ paddingBottom: "5rem" }}>
        <div style={{ height: 1500 }} />
        <button type="button" data-cy="last-control">
          Delete
        </button>
        <UnsavedChangesBar
          saving={false}
          onSave={() => {}}
          onDiscard={() => {}}
          blockedReason={{
            id: "why",
            text: "Pick at least one permission, give the token an expiry within 365 days, and remove the permissions you cannot grant.",
          }}
        />
      </div>,
    );
    cy.scrollTo("bottom");
    cy.getBySel("role-unsaved-bar").then(([bar]) => {
      const barTop = bar.getBoundingClientRect().top;
      cy.getBySel("last-control").should(([last]) => {
        expect(last.getBoundingClientRect().bottom).to.be.at.most(barTop);
      });
    });
  });
});

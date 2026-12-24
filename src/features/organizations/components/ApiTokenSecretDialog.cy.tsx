import { useState } from "react";
import { makeApiTokenCreated } from "@/tests/factories";
import { ApiTokenSecretDialog } from "./ApiTokenSecretDialog";

const created = makeApiTokenCreated();

describe("<ApiTokenSecretDialog />", () => {
  it("shows the secret, read only, and copies it", () => {
    cy.mount(
      <ApiTokenSecretDialog token={created} onClose={cy.spy().as("onClose")} />,
    );
    cy.window().then((win) => {
      cy.stub(win.navigator.clipboard, "writeText").as("writeText").resolves();
    });
    cy.getBySel("api-token-secret")
      .should("have.value", created.secret)
      .and("have.attr", "readonly");
    cy.getBySel("api-token-copy").click();
    cy.get("@writeText").should("have.been.calledOnceWith", created.secret);
    cy.getBySel("api-token-copy").should("have.text", "Copied");
    cy.getBySel("api-token-secret-close").click();
    cy.get("@onClose").should("have.been.calledOnce");
  });

  it("forgets the secret when closed", () => {
    function Host() {
      const [secret, setSecret] = useState<typeof created | null>(created);
      return secret ? (
        <ApiTokenSecretDialog token={secret} onClose={() => setSecret(null)} />
      ) : (
        <p data-cy="after-close">closed</p>
      );
    }
    cy.mount(<Host />);
    cy.getBySel("api-token-secret").should("have.value", created.secret);

    cy.getBySel("api-token-secret-close").click();
    cy.getBySel("api-token-secret-dialog").should("not.exist");
    cy.getBySel("after-close").should("be.visible");
    cy.contains(created.secret).should("not.exist");
    cy.getBySel("api-token-secret").should("not.exist");
  });
});

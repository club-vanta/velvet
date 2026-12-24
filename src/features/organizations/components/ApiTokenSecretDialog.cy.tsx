import {
  ORG_ID,
  makeApiToken,
  makeApiTokenCatalog,
  makeApiTokenCreated,
} from "@/tests/factories";
import { ApiTokenSecretDialog } from "./ApiTokenSecretDialog";
import { ApiTokensSection } from "./ApiTokensSection";

const LIST = "/organizations/{org_id}/api-tokens";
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
    cy.stubApi("GET", LIST, { body: [] });
    cy.stubApi("POST", LIST, { body: created, statusCode: 201 }).as(
      "createToken",
    );
    cy.stubApi("GET", `${LIST}/catalog`, { body: makeApiTokenCatalog() });
    cy.mount(<ApiTokensSection canManage orgId={ORG_ID} />);
    cy.getBySel("api-token-new").click();
    cy.getBySel("token-template-website_registrations").click();
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-next").click();
    cy.stubApi("GET", LIST, { body: [makeApiToken()] });
    cy.getBySel("api-token-submit").click();
    cy.wait("@createToken");
    cy.getBySel("api-token-secret").should("have.value", created.secret);

    cy.getBySel("api-token-secret-close").click();
    cy.getBySel("api-token-secret-dialog").should("not.exist");
    cy.getBySel("api-token-row-tok-1").should("be.visible");
    cy.contains(created.secret).should("not.exist");
    cy.getBySel("api-token-secret").should("not.exist");

    // Opening the dialog again starts a new token, not the last secret.
    cy.getBySel("api-token-new").click();
    cy.getBySel("token-templates").should("be.visible");
    cy.getBySel("api-token-secret").should("not.exist");
  });
});

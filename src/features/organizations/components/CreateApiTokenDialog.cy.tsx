import { ORG_ID, makeApiTokenCreated } from "@/tests/factories";
import { CreateApiTokenDialog } from "./CreateApiTokenDialog";

const LIST = "/organizations/{org_id}/api-tokens";

describe("<CreateApiTokenDialog />", () => {
  function mountDialog() {
    cy.stubApi("GET", LIST, { body: [] });
    cy.mount(
      <CreateApiTokenDialog orgId={ORG_ID} onClose={cy.spy().as("onClose")} />,
    );
  }

  it("creates a token and shows the secret once", () => {
    const created = makeApiTokenCreated();
    cy.stubApi("POST", LIST, {
      body: created,
      statusCode: 201,
      params: { org_id: ORG_ID },
    }).as("createToken");
    mountDialog();

    cy.getBySel("api-token-name").type("Sitio club-vanta.com");
    cy.getBySel("api-token-perm-registrations:create").click();
    cy.getBySel("api-token-create-submit").click();

    cy.wait("@createToken")
      .its("request.body")
      .should("deep.equal", {
        name: "Sitio club-vanta.com",
        permissions: ["registrations:create"],
        expires_at: null,
      });
    cy.getBySel("api-token-secret").should("have.value", created.secret);
    cy.getBySel("api-token-secret").should("have.attr", "readonly");
    cy.getBySel("api-token-copy").should("have.text", "Copy");
    cy.getBySel("api-token-secret-once").should(
      "have.text",
      "Copy it now: you will not see it again.",
    );
    cy.checkA11yAA();
  });

  it("sends the end of the picked day as the expiry", () => {
    cy.stubApi("POST", LIST, {
      body: makeApiTokenCreated(),
      statusCode: 201,
    }).as("createToken");
    mountDialog();
    cy.getBySel("api-token-name").type("Sitio");
    cy.getBySel("api-token-perm-registrations:create").click();
    cy.getBySel("api-token-expires").type("2027-03-01");
    cy.getBySel("api-token-create-submit").click();
    cy.wait("@createToken")
      .its("request.body.expires_at")
      .should("equal", new Date(2027, 2, 1, 23, 59, 59).toISOString());
  });

  it("needs a name and a permission", () => {
    mountDialog();
    cy.getBySel("api-token-create-submit").should("be.disabled");
    cy.getBySel("api-token-name").type("   ");
    cy.getBySel("api-token-perm-registrations:create").click();
    cy.getBySel("api-token-create-submit").should("be.disabled");
    cy.getBySel("api-token-name").type("Sitio");
    cy.getBySel("api-token-create-submit").should("be.enabled");
    cy.getBySel("api-token-perm-registrations:create").click();
    cy.getBySel("api-token-create-submit").should("be.disabled");
  });

  it("stays open with the form when creating fails", () => {
    cy.stubApiError("POST", LIST, { statusCode: 500 }).as("createToken");
    mountDialog();
    cy.getBySel("api-token-name").type("Sitio");
    cy.getBySel("api-token-perm-registrations:create").click();
    cy.getBySel("api-token-create-submit").click();
    cy.wait("@createToken");
    cy.getBySel("api-token-secret").should("not.exist");
    cy.getBySel("api-token-name").should("have.value", "Sitio");
    cy.get("@onClose").should("not.have.been.called");
  });
});

import {
  VANTA,
  stubApiTokens,
  stubOrganizationDetail,
} from "../../support/routes/organizations";
import {
  makeApiToken,
  makeApiTokenCreated,
} from "../../../src/tests/factories";

const created = makeApiTokenCreated({ id: "tok-1", name: "Sitio" });
const token = makeApiToken({ id: "tok-1", name: "Sitio" });

describe("Organization API tokens", () => {
  beforeEach(() => {
    cy.loginAs("orgAdmin");
    stubOrganizationDetail();
    cy.visit(`/organizations/${VANTA.id}`);
    cy.wait(["@getOrg", "@getMembers", "@getApiTokens"]);
  });

  it("creates, rolls, disables and deletes a token", () => {
    cy.getBySel("api-tokens-empty").should("be.visible");

    // Create: the secret shows once, then the list has the token.
    cy.stubApi("POST", "/organizations/{org_id}/api-tokens", {
      body: created,
      statusCode: 201,
      params: { org_id: VANTA.id },
    }).as("createToken");
    stubApiTokens([token], { orgId: VANTA.id });
    cy.getBySel("api-token-new").click();
    cy.getBySel("api-token-name").type("Sitio");
    cy.getBySel("api-token-perm-registrations:create").click();
    cy.getBySel("api-token-create-submit").click();
    cy.wait("@createToken");
    cy.getBySel("api-token-secret").should("have.value", created.secret);
    cy.getBySel("api-token-secret-close").click();
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-row-tok-1").should("be.visible");
    cy.contains(created.secret).should("not.exist");

    // Roll with a week of grace.
    const rolled = makeApiTokenCreated({
      ...token,
      secret: "vnt_" + "b".repeat(46),
    });
    cy.stubApi("POST", "/organizations/{org_id}/api-tokens/{token_id}/roll", {
      body: rolled,
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("rollToken");
    cy.getBySel("api-token-roll").click();
    cy.getByRole("combobox", {
      name: "Current secret keeps working",
      native: false,
    }).click();
    cy.getByRole("option", { name: "7 days", native: false }).click();
    cy.getBySel("api-token-roll-submit").click();
    cy.wait("@rollToken")
      .its("request.body")
      .should("deep.equal", { grace_seconds: 604800 });
    cy.getBySel("api-token-secret").should("have.value", rolled.secret);
    cy.getBySel("api-token-secret-close").click();

    // Disable.
    cy.stubApi("PATCH", "/organizations/{org_id}/api-tokens/{token_id}", {
      body: { ...token, status: "disabled" },
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("updateToken");
    stubApiTokens([{ ...token, status: "disabled" }], { orgId: VANTA.id });
    cy.getBySel("api-token-toggle").click();
    cy.wait("@updateToken")
      .its("request.body")
      .should("deep.equal", { status: "disabled" });
    cy.getBySel("api-token-state").should("have.text", "Disabled");

    // Delete.
    cy.stubApi("DELETE", "/organizations/{org_id}/api-tokens/{token_id}", {
      body: undefined,
      statusCode: 204,
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("deleteToken");
    stubApiTokens([], { orgId: VANTA.id });
    cy.getBySel("api-token-delete").click();
    cy.getBySel("api-token-delete-confirm").click();
    cy.wait("@deleteToken");
    cy.getBySel("api-tokens-empty").should("be.visible");
  });
});

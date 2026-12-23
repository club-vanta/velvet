import { ORG_ID, makeApiToken } from "@/tests/factories";
import { ApiTokensSection } from "./ApiTokensSection";

const LIST = "/organizations/{org_id}/api-tokens";
const ONE = "/organizations/{org_id}/api-tokens/{token_id}";
const token = makeApiToken();

describe("<ApiTokensSection />", () => {
  function mountSection(canManage = true) {
    cy.mount(<ApiTokensSection orgId={ORG_ID} canManage={canManage} />);
  }

  it("shows placeholders while loading, then the tokens", () => {
    cy.stubApi("GET", LIST, {
      body: [token],
      params: { org_id: ORG_ID },
      delay: 300,
    }).as("getApiTokens");
    mountSection();
    cy.getBySel("api-token-row-loading").should("be.visible");
    cy.getBySel("api-token-new").should("not.exist");
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-new").should("be.visible");
    cy.getBySel("api-token-row-loading").should("not.exist");
    cy.getBySel("api-token-row-tok-1").should("be.visible");
    cy.checkA11yAA();
  });

  it("says when there are no tokens", () => {
    cy.stubApi("GET", LIST, { body: [], params: { org_id: ORG_ID } });
    mountSection();
    cy.getBySel("api-tokens-empty").should("have.text", "No tokens yet.");
  });

  it("shows an error with a retry", () => {
    cy.stubApiError("GET", LIST, { statusCode: 500 }).as("getApiTokens");
    mountSection();
    cy.getBySel("api-tokens-error").should(
      "contain.text",
      "Failed to load the tokens",
    );
    cy.getBySel("api-tokens-empty").should("not.exist");
    cy.stubApi("GET", LIST, { body: [token] }).as("getApiTokens");
    cy.getBySel("api-tokens-error").contains("button", "Retry").click();
    cy.getBySel("api-token-row-tok-1").should("be.visible");
  });

  it("tells a viewer without the permission, without asking for the list", () => {
    // failOnUnstubbedApiRequests fails the test if the list is requested.
    mountSection(false);
    cy.getBySel("api-tokens-forbidden").should(
      "have.text",
      "Only an admin of this organization manages its tokens.",
    );
    cy.getBySel("api-token-new").should("not.exist");
    cy.getBySel("api-tokens-table").should("not.exist");
  });

  it("says the same when the backend refuses a role that changed", () => {
    cy.stubApiError("GET", LIST, { statusCode: 403 }).as("getApiTokens");
    mountSection();
    cy.wait("@getApiTokens");
    cy.getBySel("api-tokens-forbidden").should(
      "have.text",
      "Only an admin of this organization manages its tokens.",
    );
    cy.getBySel("api-token-new").should("not.exist");
    cy.getBySel("api-tokens-table").should("not.exist");
  });

  it("disables a token and reloads the list", () => {
    cy.stubApi("GET", LIST, { body: [token] }).as("getApiTokens");
    cy.stubApi("PATCH", ONE, {
      body: { ...token, status: "disabled" },
      params: { org_id: ORG_ID, token_id: "tok-1" },
    }).as("updateToken");
    mountSection();
    cy.wait("@getApiTokens");
    cy.stubApi("GET", LIST, { body: [{ ...token, status: "disabled" }] }).as(
      "getApiTokens",
    );
    cy.getBySel("api-token-toggle").click();
    cy.wait("@updateToken")
      .its("request.body")
      .should("deep.equal", { status: "disabled" });
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-toggle").should("have.text", "Enable");
  });

  it("enables a disabled token", () => {
    const off = makeApiToken({ status: "disabled" });
    cy.stubApi("GET", LIST, { body: [off] });
    cy.stubApi("PATCH", ONE, { body: token }).as("updateToken");
    mountSection();
    cy.getBySel("api-token-toggle").click();
    cy.wait("@updateToken")
      .its("request.body")
      .should("deep.equal", { status: "active" });
  });
});

import {
  VANTA,
  stubApiTokenCatalog,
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
    cy.visit(`/organizations/${VANTA.id}/tokens`);
    cy.wait("@getApiTokens");
  });

  it("lists the tokens as links to their screens", () => {
    cy.getBySel("api-tokens-empty").should("be.visible");
    stubApiTokens([token], { orgId: VANTA.id });
    cy.reload();
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-row-tok-1")
      .should("contain.text", "Sitio")
      .and("have.attr", "href", `/organizations/${VANTA.id}/tokens/tok-1`);
    cy.getBySel("api-token-new").should(
      "have.attr",
      "href",
      `/organizations/${VANTA.id}/tokens/new`,
    );
  });

  // The create and edit flow moves to the token screens: Task 6 rewrites it.
  it.skip("creates, edits, rolls, disables and deletes a token", () => {
    cy.getBySel("api-tokens-empty").should("be.visible");

    // Create: the secret shows once, then the list has the token.
    cy.stubApi("POST", "/organizations/{org_id}/api-tokens", {
      body: created,
      statusCode: 201,
      params: { org_id: VANTA.id },
    }).as("createToken");
    stubApiTokens([token], { orgId: VANTA.id });
    stubApiTokenCatalog({ orgId: VANTA.id });
    cy.getBySel("api-token-new").click();
    cy.wait("@getApiTokenCatalog");
    cy.getBySel("token-template-website_registrations").click();
    cy.getBySel("api-token-name-input").clear();
    cy.getBySel("api-token-name-input").type("Sitio");
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-worker-note").should("be.visible");
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-submit").click();
    cy.wait("@createToken")
      .its("request.body")
      .should("deep.equal", {
        name: "Sitio",
        permissions: ["registrations:create"],
        not_before: null,
        expires_at: null,
        ip_filter: { in: [], not_in: [] },
      });
    cy.getBySel("api-token-secret").should("have.value", created.secret);
    cy.getBySel("api-token-secret-close").click();
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-row-tok-1").should("be.visible");
    cy.contains(created.secret).should("not.exist");

    // Edit: only the new name is sent.
    cy.stubApi("PATCH", "/organizations/{org_id}/api-tokens/{token_id}", {
      body: { ...token, name: "Sitio web" },
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("editToken");
    cy.getBySel("api-token-edit").click();
    cy.getBySel("api-token-name-input").clear();
    cy.getBySel("api-token-name-input").type("Sitio web");
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-submit").click();
    cy.wait("@editToken")
      .its("request.body")
      .should("deep.equal", { name: "Sitio web" });
    cy.getBySel("api-token-dialog").should("not.exist");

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

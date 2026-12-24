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

  it("creates, edits, rolls, disables and deletes a token on a phone", () => {
    cy.viewport(375, 812);
    cy.getBySel("api-tokens-empty").should("be.visible");

    // Create: the secret shows once, then the token has its own screen.
    cy.stubApi("POST", "/organizations/{org_id}/api-tokens", {
      body: created,
      statusCode: 201,
      params: { org_id: VANTA.id },
    }).as("createToken");
    stubApiTokenCatalog({ orgId: VANTA.id });
    cy.getBySel("api-token-new").click();
    cy.wait("@getApiTokenCatalog");
    cy.getBySel("token-template").click();
    cy.getBySel("token-template-website_registrations").click();
    cy.getBySel("api-token-name-input").clear();
    cy.getBySel("api-token-name-input").type("Sitio");
    stubApiTokens([token], { orgId: VANTA.id });
    cy.getBySel("token-save").click();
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
    cy.getBySel("sub-page-title").should("have.text", "Sitio");
    cy.contains(created.secret).should("not.exist");

    // Edit: only the new name is sent.
    const renamed = { ...token, name: "Sitio web" };
    cy.stubApi("PATCH", "/organizations/{org_id}/api-tokens/{token_id}", {
      body: renamed,
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("editToken");
    stubApiTokens([renamed], { orgId: VANTA.id });
    cy.getBySel("api-token-name-input").clear();
    cy.getBySel("api-token-name-input").type("Sitio web");
    cy.getBySel("token-save").click();
    cy.wait("@editToken")
      .its("request.body")
      .should("deep.equal", { name: "Sitio web" });
    cy.getBySel("token-unsaved-bar").should("not.exist");

    // Roll with a week of grace.
    const rolled = makeApiTokenCreated({
      ...renamed,
      secret: "vnt_" + "b".repeat(46),
    });
    cy.stubApi("POST", "/organizations/{org_id}/api-tokens/{token_id}/roll", {
      body: rolled,
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("rollToken");
    cy.getBySel("api-token-roll").scrollIntoView();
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
    const disabled = { ...renamed, status: "disabled" as const };
    cy.stubApi("PATCH", "/organizations/{org_id}/api-tokens/{token_id}", {
      body: disabled,
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("updateToken");
    stubApiTokens([disabled], { orgId: VANTA.id });
    cy.getBySel("api-token-toggle").scrollIntoView();
    cy.getBySel("api-token-toggle").click();
    cy.wait("@updateToken")
      .its("request.body")
      .should("deep.equal", { status: "disabled" });
    cy.getBySel("api-token-state").should("have.text", "Disabled");

    // Delete, with the save bar showing: it must not cover the button.
    cy.stubApi("DELETE", "/organizations/{org_id}/api-tokens/{token_id}", {
      body: undefined,
      statusCode: 204,
      params: { org_id: VANTA.id, token_id: "tok-1" },
    }).as("deleteToken");
    cy.getBySel("api-token-name-input").type("!");
    cy.getBySel("token-unsaved-bar").should("be.visible");
    stubApiTokens([], { orgId: VANTA.id });
    cy.getBySel("api-token-delete").scrollIntoView();
    cy.getBySel("api-token-delete").click();
    cy.getBySel("api-token-delete-confirm").click();
    cy.wait("@deleteToken");
    cy.getBySel("api-tokens-empty").should("be.visible");
  });
});

import { Route, Routes } from "react-router-dom";
import { ORG_ID, makeApiToken } from "@/tests/factories";
import { stubApiTokens } from "../../../cypress/support/routes/organizations";
import { OrgTokensPage } from "./OrgTokensPage";

const LIST = "/organizations/{org_id}/api-tokens";
const listPath = `/organizations/${ORG_ID}/tokens`;
const site = makeApiToken({
  id: "tok-site",
  name: "Sitio",
  last_used_at: "2026-12-10T15:00:00Z",
});
const off = makeApiToken({
  id: "tok-off",
  name: "Viejo",
  status: "disabled",
  expires_at: "2027-03-01T12:00:00Z",
});
const fresh = makeApiToken({ id: "tok-new", name: "Nuevo" });

function mountList(canManage = true, lang: "en" | "es" = "en") {
  cy.mount(
    <Routes>
      <Route
        path="/organizations/:orgId/tokens"
        element={<OrgTokensPage orgId={ORG_ID} canManage={canManage} />}
      />
      <Route
        path="/organizations/:orgId/tokens/:tokenId"
        element={<p data-cy="token-screen">token screen</p>}
      />
    </Routes>,
    { as: "orgAdmin", path: listPath, lang },
  );
}

describe("<OrgTokensPage />", () => {
  it("lists a link per token with its status, last use and expiry", () => {
    stubApiTokens([site, off, fresh]);
    mountList();
    cy.getBySel("sub-page-title").should("have.text", "API tokens");
    cy.getBySel("sub-page-back").should(
      "have.attr",
      "href",
      `/organizations/${ORG_ID}`,
    );
    cy.getBySel("api-token-new")
      .should("have.attr", "href", `${listPath}/new`)
      .and("have.text", "New token");
    cy.getBySel("api-token-list").find("a").should("have.length", 3);
    cy.getBySel("api-token-row-tok-site")
      .should("have.attr", "href", `${listPath}/tok-site`)
      .within(() => {
        cy.getBySel("api-token-name").should("have.text", "Sitio");
        cy.getBySel("api-token-state").should("have.text", "Active");
        cy.getBySel("api-token-last-used").should(
          "have.text",
          "Last used: 10 dic, 03:00 p. m.",
        );
        cy.getBySel("api-token-expires").should("not.exist");
      });
    cy.getBySel("api-token-row-tok-off").within(() => {
      cy.getBySel("api-token-state").should("have.text", "Disabled");
      cy.getBySel("api-token-last-used").should(
        "have.text",
        "Last used: never",
      );
      cy.getBySel("api-token-expires").should(
        "have.text",
        "Expires 1 de mar de 2027",
      );
    });
    cy.getBySel("api-token-row-tok-new").within(() => {
      cy.getBySel("api-token-state").should("have.text", "Active");
      cy.getBySel("api-token-last-used").should(
        "have.text",
        "Last used: never",
      );
      cy.getBySel("api-token-expires").should("not.exist");
    });
    cy.getBySel("api-token-row-tok-site").click();
    cy.getBySel("token-screen").should("be.visible");
  });

  it("speaks Spanish in a row", () => {
    stubApiTokens([off]);
    mountList(true, "es");
    cy.getBySel("api-token-row-tok-off").within(() => {
      cy.getBySel("api-token-state").should("have.text", "Deshabilitado");
      cy.getBySel("api-token-last-used").should(
        "have.text",
        "Último uso: nunca",
      );
      cy.getBySel("api-token-expires").should(
        "have.text",
        "Vence el 1 de mar de 2027",
      );
    });
  });

  it("rings the back arrow when it has keyboard focus", () => {
    stubApiTokens([]);
    mountList();
    cy.getBySel("api-tokens-empty").should("be.visible");
    cy.getBySel("sub-page-back").should("have.css", "box-shadow", "none");
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.getBySel("sub-page-back")
      .should("have.focus")
      .and("not.have.css", "box-shadow", "none");
  });

  it("says so when there are no tokens", () => {
    stubApiTokens([]);
    mountList();
    cy.getBySel("api-tokens-empty").should("have.text", "No tokens yet.");
    cy.getBySel("api-token-list").should("not.exist");
    cy.getBySel("api-token-new").should("be.visible");
  });

  it("shows a skeleton while the tokens load", () => {
    stubApiTokens([site], { delay: 300 });
    mountList();
    cy.getBySel("api-tokens-loading").should("be.visible");
    cy.getBySel("api-token-new").should("not.exist");
    cy.wait("@getApiTokens");
    cy.getBySel("api-tokens-loading").should("not.exist");
    cy.getBySel("api-token-row-tok-site").should("be.visible");
  });

  it("retries after a load error", () => {
    cy.stubApiError("GET", LIST, { statusCode: 500 }).as("getApiTokens");
    mountList();
    cy.wait("@getApiTokens");
    cy.getBySel("api-tokens-error").should(
      "contain.text",
      "Failed to load the tokens",
    );
    cy.getBySel("api-token-new").should("not.exist");
    cy.getBySel("api-tokens-empty").should("not.exist");
    stubApiTokens([site]);
    cy.getBySel("api-tokens-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).click(),
    );
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-row-tok-site").should("be.visible");
    cy.getBySel("api-tokens-error").should("not.exist");
  });

  it("tells a viewer without the permission, without asking for the list", () => {
    // failOnUnstubbedApiRequests fails the test if the list is requested.
    mountList(false);
    cy.getBySel("api-tokens-forbidden").should(
      "have.text",
      "Only an admin of this organization manages its tokens.",
    );
    cy.getBySel("api-token-new").should("not.exist");
    cy.getBySel("api-token-list").should("not.exist");
  });

  it("says the same when the backend refuses a role that changed", () => {
    cy.stubApiError("GET", LIST, { statusCode: 403 }).as("getApiTokens");
    mountList();
    cy.wait("@getApiTokens");
    cy.getBySel("api-tokens-forbidden").should("be.visible");
    cy.getBySel("api-tokens-error").should("not.exist");
    cy.getBySel("api-token-new").should("not.exist");
  });

  it("has no accessibility violations on a phone", () => {
    cy.viewport(375, 812);
    stubApiTokens([site, off, fresh]);
    mountList();
    cy.getBySel("api-token-row-tok-site").should("be.visible");
    cy.checkA11yAA();
  });
});

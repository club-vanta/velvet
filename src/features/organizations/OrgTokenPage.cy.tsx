import { Route, Routes } from "react-router-dom";
import {
  ORG_ID,
  makeApiToken,
  makeApiTokenCatalog,
  makeApiTokenCreated,
} from "@/tests/factories";
import type { Schema } from "@/tests/factories";
import {
  stubApiTokenCatalog,
  stubApiTokens,
} from "../../../cypress/support/routes/organizations";
import { OrgTokenPage } from "./OrgTokenPage";
import { OrgTokensPage } from "./OrgTokensPage";

const CATALOG = "/organizations/{org_id}/api-tokens/catalog";
const LIST = "/organizations/{org_id}/api-tokens";
const ONE = "/organizations/{org_id}/api-tokens/{token_id}";
const listPath = `/organizations/${ORG_ID}/tokens`;
// 10:00 UTC; Cypress runs with TZ=UTC, so local dates are UTC dates.
const NOW = Date.UTC(2026, 11, 24, 10, 0, 0);

const puerta = makeApiToken({
  id: "tok-door",
  name: "Puerta",
  permissions: ["meetups:read", "rsvps:edit"],
  expires_at: "2027-03-01T23:59:59Z",
  ip_filter: { in: ["10.0.0.0/8"], not_in: [] },
});

/** The token routes at `path`, as the org page wires them. */
function mountTokens(path: string, canManage = true) {
  cy.clock(NOW, ["Date"]);
  const screen = <OrgTokenPage orgId={ORG_ID} canManage={canManage} />;
  cy.mount(
    <Routes>
      <Route
        path="/organizations/:orgId/tokens"
        element={<OrgTokensPage orgId={ORG_ID} canManage={canManage} />}
      />
      <Route path="/organizations/:orgId/tokens/new" element={screen} />
      <Route path="/organizations/:orgId/tokens/:tokenId" element={screen} />
    </Routes>,
    { as: "orgAdmin", path },
  );
}

function openNew(tokens: Schema<"ApiToken">[] = []) {
  stubApiTokens(tokens);
  stubApiTokenCatalog();
  mountTokens(`${listPath}/new`);
  cy.wait("@getApiTokenCatalog");
}

function openToken(token: Schema<"ApiToken"> = puerta) {
  stubApiTokens([token]);
  stubApiTokenCatalog();
  mountTokens(`${listPath}/${token.id}`);
  cy.wait("@getApiTokens");
}

const level = (resource: string, value: string) =>
  cy.getBySel(`token-resource-${resource}`).find(`input[value="${value}"]`);
const pickLevel = (resource: string, value: string) =>
  cy
    .getBySel(`token-resource-${resource}`)
    .findBySel(`token-level-${value}`)
    .click();
const pickTemplate = (key: string) => {
  cy.getBySel("token-template").click();
  cy.getBySel(`token-template-${key}`).click();
};
const nameInput = () => cy.getBySel("api-token-name-input");
const typeName = (name: string) => {
  nameInput().clear();
  nameInput().type(name);
};

describe("<OrgTokenPage /> new token", () => {
  beforeEach(() => cy.viewport(1280, 900));

  it("creates a token from a template", () => {
    const saved = makeApiToken({
      id: "tok-site",
      name: "Website sign-up form",
      permissions: ["registrations:create"],
    });
    const created = makeApiTokenCreated(saved);
    cy.stubApi("POST", LIST, {
      body: created,
      statusCode: 201,
      params: { org_id: ORG_ID },
    }).as("create");
    openNew([puerta]);
    cy.getBySel("sub-page-title").should("have.text", "New API token");
    cy.getBySel("token-unsaved-bar").should("not.exist");
    pickTemplate("website_registrations");
    nameInput().should("have.value", "Website sign-up form");
    cy.getBySel("token-create-switch").should("have.attr", "data-checked");
    cy.getBySel("token-template-hint").should(
      "have.text",
      "The site's form sends sign-up requests.",
    );
    cy.checkA11yAA();
    // The refetch after create outlasts every assertion: the screen must not wait for it.
    stubApiTokens([saved, puerta], { delay: 10_000 });
    cy.getBySel("token-save").click();
    cy.wait("@create")
      .its("request.body")
      .should("deep.equal", {
        name: "Website sign-up form",
        permissions: ["registrations:create"],
        not_before: null,
        expires_at: null,
        ip_filter: { in: [], not_in: [] },
      });
    cy.getBySel("api-token-secret").should("have.value", created.secret);
    cy.getBySel("token-unsaved-bar").should("not.exist");
    cy.getBySel("api-token-secret-close").click();
    cy.getBySel("sub-page-title").should("have.text", "Website sign-up form");
    cy.getBySel("org-item-not-found").should("not.exist");
    cy.getBySel("api-token-loading").should("not.exist");
    nameInput().should("have.value", "Website sign-up form");
    cy.getBySel("token-template").should("not.exist");
    cy.getBySel("token-unsaved-bar").should("not.exist");
    cy.contains(created.secret).should("not.exist");
  });

  it("stays while the create runs, then shows the secret", () => {
    const created = makeApiTokenCreated({ id: "tok-bot", name: "Bot" });
    cy.stubApi("POST", LIST, {
      body: created,
      statusCode: 201,
      delay: 1500,
    }).as("create");
    openNew();
    nameInput().type("Bot");
    pickLevel("sync", "edit");
    cy.getBySel("token-save").click();
    cy.getBySel("sub-page-back").click();
    cy.getBySel("token-discard-dialog")
      .findBySel("dialog-confirm")
      .should("be.disabled");
    cy.getBySel("sub-page-title").should("have.text", "New API token");
    cy.wait("@create");
    cy.getBySel("api-token-secret").should("have.value", created.secret);
    cy.getBySel("token-discard-dialog").should("not.exist");
    cy.getBySel("sub-page-title").should("have.text", "New API token");
  });

  it("keeps a typed name when picking a template", () => {
    openNew();
    typeName("Mi puerta");
    pickTemplate("door_app");
    cy.getBySel("token-template-confirm").should("not.exist");
    nameInput().should("have.value", "Mi puerta");
    level("rsvps", "edit").should("be.checked");
    cy.getBySel("token-expires")
      .findBySel("window-date")
      .should("have.value", "2027-03-24");
  });

  it("asks before a template overwrites chosen permissions", () => {
    openNew();
    pickLevel("sync", "edit");
    pickTemplate("door_app");
    cy.getBySel("token-template-confirm")
      .should("contain.text", "Discard this token's changes?")
      .contains("button", "Keep editing")
      .click();
    level("sync", "edit").should("be.checked");
    level("rsvps", "none").should("be.checked");
    pickTemplate("door_app");
    cy.getBySel("token-template-confirm").contains("button", "Discard").click();
    level("sync", "none").should("be.checked");
    level("rsvps", "edit").should("be.checked");
    cy.getBySel("token-template-value").should("have.text", "Door app");
  });

  it("disables Save with the reason while the name is empty", () => {
    openNew();
    // An untouched form does not scold yet.
    cy.getBySel("api-token-name-error").should("not.exist");
    nameInput().should("not.have.attr", "aria-invalid");
    pickLevel("meetups", "read");
    cy.getBySel("api-token-name-error")
      .should("have.text", "Give the token a name.")
      .invoke("attr", "id")
      .then((id) => {
        nameInput()
          .should("have.attr", "aria-invalid", "true")
          .and("have.attr", "aria-describedby", id);
      });
    cy.getBySel("token-save").should("be.disabled");
    cy.getBySel("unsaved-bar-blocked-reason")
      .should("have.text", "Give the token a name.")
      .invoke("attr", "id")
      .then((id) => {
        cy.getBySel("token-save").should("have.attr", "aria-describedby", id);
      });
    nameInput().type("Bot");
    cy.getBySel("api-token-name-error").should("not.exist");
    nameInput().should("not.have.attr", "aria-invalid");
    cy.getBySel("unsaved-bar-blocked-reason").should("not.exist");
    cy.getBySel("token-save").should("be.enabled");
  });

  it("shows the expiry problem of a contact token", () => {
    openNew();
    nameInput().type("Bot");
    pickLevel("contact", "read");
    const text = "A token with contact details must expire within 365 days.";
    cy.getBySel("token-expires")
      .findBySel("window-error")
      .should("have.text", text);
    cy.getBySel("unsaved-bar-blocked-reason").should("have.text", text);
    cy.getBySel("token-save").should("be.disabled");
    cy.getBySel("token-expires").findBySel("window-date").type("2027-01-31");
    cy.getBySel("token-save").should("be.enabled");
  });

  it("shows the warnings", () => {
    openNew();
    nameInput().type("Bot");
    pickLevel("contact", "edit");
    cy.getBySel("token-warning").then((items) => {
      expect([...items].map((i) => i.textContent)).to.deep.equal([
        "This token can see the phone numbers and Instagram of every guest.",
        "This token never expires.",
        "This token can change data from any IP address. Consider allowing only yours.",
      ]);
    });
  });

  it("turns on what a permission needs and says so", () => {
    openNew();
    pickLevel("registrations", "edit");
    cy.getBySel("token-resource-registrations")
      .findBySel("token-resource-note")
      .should(
        "have.text",
        "Also turned on Guests: edit and Contact details: edit, which this needs.",
      );
    level("guests", "edit").should("be.checked");
  });

  it("refuses a valid-from after the expiry", () => {
    openNew();
    nameInput().type("Cron");
    pickLevel("sync", "edit");
    cy.getBySel("token-not-before").findBySel("window-date").type("2027-02-01");
    cy.getBySel("token-expires").findBySel("window-date").type("2027-01-01");
    cy.getBySel("token-not-before")
      .findBySel("window-error")
      .should("have.text", "Valid from must be before the expiry.");
    cy.getBySel("token-save").should("be.disabled");
  });

  it("disables what the caller cannot grant", () => {
    stubApiTokens([]);
    cy.stubApi("GET", CATALOG, {
      body: makeApiTokenCatalog({ notGrantable: ["contact:edit"] }),
      params: { org_id: ORG_ID },
    });
    mountTokens(`${listPath}/new`);
    level("contact", "edit").should("be.disabled");
    level("contact", "read").should("be.enabled");
  });
});

describe("<OrgTokenPage /> loading and access", () => {
  beforeEach(() => cy.viewport(1280, 900));

  it("shows a skeleton while the token list or the catalog loads", () => {
    stubApiTokens([puerta], { delay: 400 });
    cy.stubApi("GET", CATALOG, {
      body: makeApiTokenCatalog(),
      delay: 800,
    }).as("getCatalog");
    mountTokens(`${listPath}/${puerta.id}`);
    cy.getBySel("api-token-loading").should("be.visible");
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-loading").should("be.visible");
    cy.getBySel("org-item-not-found").should("not.exist");
    cy.wait("@getCatalog");
    cy.getBySel("api-token-loading").should("not.exist");
    nameInput().should("have.value", "Puerta");
  });

  it("retries after the catalog fails", () => {
    stubApiTokens([]);
    cy.stubApiError("GET", CATALOG, { statusCode: 500 });
    mountTokens(`${listPath}/new`);
    cy.getBySel("api-token-error").should(
      "contain.text",
      "Failed to load the permissions",
    );
    cy.stubApi("GET", CATALOG, {
      body: makeApiTokenCatalog(),
      delay: 800,
    }).as("getCatalog");
    cy.getBySel("api-token-retry").should("have.text", "Retry").click();
    // A query with no data goes back to loading: the skeleton is the feedback.
    cy.getBySel("api-token-error").should("not.exist");
    cy.getBySel("api-token-loading").should("be.visible");
    cy.wait("@getCatalog");
    nameInput().should("be.visible");
  });

  it("shows the forbidden line after a 403", () => {
    cy.stubApiError("GET", LIST, { statusCode: 403 });
    stubApiTokenCatalog();
    mountTokens(`${listPath}/${puerta.id}`);
    cy.getBySel("api-tokens-forbidden").should("contain.text", "Only an admin");
    nameInput().should("not.exist");
  });

  it("shows the forbidden line without the permission, asking nothing", () => {
    stubApiTokens([puerta]);
    stubApiTokenCatalog();
    mountTokens(`${listPath}/new`, false);
    cy.getBySel("api-tokens-forbidden").should("be.visible");
    nameInput().should("not.exist");
    cy.get("@getApiTokens.all").should("have.length", 0);
    cy.get("@getApiTokenCatalog.all").should("have.length", 0);
  });

  it("shows not found for an unknown token id", () => {
    stubApiTokens([puerta]);
    stubApiTokenCatalog();
    mountTokens(`${listPath}/tok-gone`);
    cy.getBySel("org-item-not-found")
      .should("contain.text", "This token does not exist.")
      .find("a")
      .should("have.attr", "href", listPath);
    nameInput().should("not.exist");
  });
});

describe("<OrgTokenPage /> existing token", () => {
  beforeEach(() => cy.viewport(1280, 900));

  it("saves only what changed", () => {
    cy.stubApi("PATCH", ONE, {
      body: { ...puerta, name: "Puerta 2" },
      params: { org_id: ORG_ID, token_id: puerta.id },
    }).as("update");
    openToken();
    cy.getBySel("sub-page-title").should("have.text", "Puerta");
    cy.getBySel("token-template").should("not.exist");
    level("rsvps", "edit").should("be.checked");
    cy.getBySel("token-ip-in")
      .findBySel("ip-entry")
      .should("have.text", "10.0.0.0/8");
    typeName("Puerta 2");
    cy.getBySel("token-unsaved-status").should(
      "have.text",
      "This token has unsaved changes",
    );
    cy.getBySel("token-save").click();
    cy.wait("@update")
      .its("request.body")
      .should("deep.equal", { name: "Puerta 2" });
  });

  it("hides the save bar after a successful edit", () => {
    const renamed = { ...puerta, name: "Puerta 2" };
    cy.stubApi("PATCH", ONE, { body: renamed }).as("update");
    openToken();
    typeName("Puerta 2");
    stubApiTokens([renamed]);
    cy.getBySel("token-save").click();
    cy.wait("@update");
    cy.getBySel("token-unsaved-bar").should("not.exist");
    cy.getBySel("token-unsaved-status").should("have.text", "");
    nameInput().should("have.value", "Puerta 2");
  });

  it("hides the save bar when the edit matches the token", () => {
    openToken();
    nameInput().type("x");
    cy.getBySel("token-unsaved-bar").should("be.visible");
    nameInput().type("{backspace}");
    cy.getBySel("token-unsaved-bar").should("not.exist");
    pickLevel("bans", "read");
    cy.getBySel("token-unsaved-bar").should("be.visible");
    pickLevel("bans", "none");
    cy.getBySel("token-unsaved-bar").should("not.exist");
  });

  it("warns when an edit removes the website form's permission", () => {
    openToken(makeApiToken({ expires_at: "2027-03-01T23:59:59Z" }));
    pickLevel("meetups", "read");
    cy.getBySel("token-warning").should(
      "have.text",
      "The website form's permission is removed: the site's form stops working with this token.",
    );
  });

  it("asks before leaving with unsaved changes", () => {
    openToken();
    typeName("Otro nombre");
    cy.getBySel("sub-page-back").click();
    cy.getBySel("token-discard-dialog")
      .should("contain.text", "Discard this token's changes?")
      .contains("button", "Keep editing")
      .click();
    nameInput().should("have.value", "Otro nombre");
    cy.getBySel("sub-page-back").click();
    cy.getBySel("token-discard-dialog").contains("button", "Discard").click();
    cy.getBySel("api-token-list").should("be.visible");
    cy.getBySel(`api-token-row-${puerta.id}`).click();
    nameInput().should("have.value", "Puerta");
    cy.getBySel("token-unsaved-bar").should("not.exist");
  });
});

describe("<OrgTokenPage /> actions", () => {
  beforeEach(() => cy.viewport(1280, 900));

  it("keeps unsaved changes after disabling the token", () => {
    const disabled = { ...puerta, status: "disabled" as const };
    cy.stubApi("PATCH", ONE, {
      body: disabled,
      params: { org_id: ORG_ID, token_id: puerta.id },
    }).as("update");
    openToken();
    cy.getBySel("api-token-state").should("have.text", "Active");
    typeName("Otro nombre");
    stubApiTokens([disabled]);
    cy.getBySel("api-token-toggle").should("have.text", "Disable").click();
    cy.wait("@update").its("request.body").should("deep.equal", {
      status: "disabled",
    });
    cy.wait("@getApiTokens");
    cy.getBySel("api-token-state").should("have.text", "Disabled");
    cy.getBySel("api-token-toggle").should("have.text", "Enable");
    nameInput().should("have.value", "Otro nombre");
    cy.getBySel("token-unsaved-bar").should("be.visible");
  });

  it("keeps unsaved changes after rolling the token", () => {
    const rolled = makeApiTokenCreated(puerta);
    cy.stubApi("POST", `${ONE}/roll`, {
      body: rolled,
      params: { org_id: ORG_ID, token_id: puerta.id },
    }).as("roll");
    openToken();
    typeName("Otro nombre");
    cy.getBySel("api-token-roll").click();
    cy.getBySel("api-token-roll-submit").click();
    cy.wait("@roll");
    cy.getBySel("api-token-secret").should("have.value", rolled.secret);
    cy.getBySel("api-token-secret-close").click();
    nameInput().should("have.value", "Otro nombre");
    cy.getBySel("token-unsaved-bar").should("be.visible");
  });

  it("keeps the form and the list under the error when a refetch fails, and Retry waits for it", () => {
    cy.stubApi("PATCH", ONE, {
      body: { ...puerta, status: "disabled" as const },
      params: { org_id: ORG_ID, token_id: puerta.id },
    }).as("update");
    openToken();
    cy.stubApiError("GET", LIST, { statusCode: 500 }).as("refetch");
    cy.getBySel("api-token-toggle").click();
    cy.wait("@update");
    cy.wait("@refetch");
    cy.getBySel("api-token-error").should(
      "contain.text",
      "Failed to load the tokens",
    );
    nameInput().should("have.value", "Puerta");
    cy.getBySel("sub-page-back").click();
    // The list refetches its stale data on mount and fails again.
    // Each failed fetch is tried twice: two after the disable, two now.
    cy.get("@refetch.all").should("have.length", 4);
    cy.getBySel("api-tokens-error").should("be.visible");
    cy.getBySel("api-token-row-tok-door").should("be.visible");
    cy.getBySel("api-token-new").should("be.visible");
    stubApiTokens([puerta], { delay: 800 });
    cy.getBySel("api-tokens-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).should("be.enabled").click(),
    );
    cy.getBySel("api-tokens-error").within(() =>
      cy.getByRole("button", { name: "Retry" }).should("be.disabled"),
    );
    cy.wait("@getApiTokens");
    cy.getBySel("api-tokens-error").should("not.exist");
    cy.getBySel("api-token-row-tok-door").should("be.visible");
  });

  it("keeps the new secret and the form when the refetch after a roll fails", () => {
    const rolled = makeApiTokenCreated(puerta);
    cy.stubApi("POST", `${ONE}/roll`, {
      body: rolled,
      params: { org_id: ORG_ID, token_id: puerta.id },
    }).as("roll");
    openToken();
    typeName("Otro nombre");
    cy.stubApiError("GET", LIST, { statusCode: 500 }).as("refetch");
    cy.getBySel("api-token-roll").click();
    cy.getBySel("api-token-roll-submit").click();
    cy.wait("@roll");
    cy.wait("@refetch");
    cy.getBySel("api-token-error").should("be.visible");
    cy.getBySel("api-token-secret").should("have.value", rolled.secret);
    cy.getBySel("api-token-secret-close").click();
    nameInput().should("have.value", "Otro nombre");
    cy.getBySel("token-unsaved-bar").should("be.visible");
  });

  it("deletes the token and leaves to the list even with unsaved changes", () => {
    cy.stubApi("DELETE", ONE, {
      body: undefined,
      statusCode: 204,
      params: { org_id: ORG_ID, token_id: puerta.id },
    }).as("delete");
    openToken();
    typeName("Otro nombre");
    cy.getBySel("api-token-delete").click();
    stubApiTokens([]);
    cy.getBySel("api-token-delete-confirm").click();
    cy.wait("@delete");
    cy.getBySel("token-discard-dialog").should("not.exist");
    cy.getBySel("api-tokens-empty").should("be.visible");
  });

  it("stays on the screen when the delete is cancelled", () => {
    openToken();
    cy.getBySel("api-token-delete").click();
    cy.contains("button", "Cancel").click();
    cy.getBySel("api-token-delete-dialog").should("not.exist");
    nameInput().should("have.value", "Puerta");
  });

  it("has no actions on a new token", () => {
    openNew();
    cy.getBySel("api-token-actions").should("not.exist");
  });
});

describe("<OrgTokenPage /> on a phone", () => {
  beforeEach(() => cy.viewport(375, 812));

  it("wraps a long token name in the title instead of cutting it", () => {
    const name = "Integracion del formulario de inscripciones del sitio web";
    openToken({ ...puerta, name });
    cy.getBySel("sub-page-title")
      .should("have.text", name)
      .and(([title]) => {
        expect(title.scrollWidth).to.be.at.most(title.clientWidth);
        expect(title.getBoundingClientRect().right).to.be.at.most(375);
      });
  });

  it("fits the new token form", () => {
    openNew();
    pickTemplate("door_app");
    cy.getBySel("token-resource-rsvps")
      .findBySel("token-level")
      .should("be.visible");
    cy.getBySel("token-unsaved-bar").should("be.visible");
    cy.checkA11yAA();
  });
});

import {
  ORG_ID,
  makeApiToken,
  makeApiTokenCatalog,
  makeApiTokenCreated,
} from "@/tests/factories";
import type { components } from "@/api/types";
import { ApiTokenDialog } from "./ApiTokenDialog";

type ApiToken = components["schemas"]["ApiToken"];

const CATALOG = "/organizations/{org_id}/api-tokens/catalog";
const LIST = "/organizations/{org_id}/api-tokens";
const ONE = "/organizations/{org_id}/api-tokens/{token_id}";
// 10:00 UTC; Cypress runs with TZ=UTC, so local dates are UTC dates.
const NOW = Date.UTC(2026, 11, 24, 10, 0, 0);

function mountDialog({
  token,
  catalog = makeApiTokenCatalog(),
}: {
  token?: ApiToken;
  catalog?: ReturnType<typeof makeApiTokenCatalog>;
} = {}) {
  cy.clock(NOW, ["Date"]);
  cy.stubApi("GET", CATALOG, { body: catalog, params: { org_id: ORG_ID } }).as(
    "getCatalog",
  );
  cy.mount(
    <ApiTokenDialog
      orgId={ORG_ID}
      token={token}
      onClose={cy.spy().as("onClose")}
    />,
  );
  cy.wait("@getCatalog");
}

const level = (resource: string, value: string) =>
  cy.getBySel(`token-resource-${resource}`).find(`input[value="${value}"]`);

const pickLevel = (resource: string, value: string) =>
  cy
    .getBySel(`token-resource-${resource}`)
    .findBySel(`token-level-${value}`)
    .click();

describe("<ApiTokenDialog /> creating", () => {
  beforeEach(() => cy.viewport(1280, 900));

  it("shows placeholders while the catalog loads, then the templates", () => {
    cy.stubApi("GET", CATALOG, {
      body: makeApiTokenCatalog(),
      delay: 300,
    }).as("getCatalog");
    cy.mount(<ApiTokenDialog orgId={ORG_ID} onClose={cy.spy()} />);
    cy.getBySel("api-token-catalog-loading").should("be.visible");
    cy.wait("@getCatalog");
    cy.getBySel("api-token-step").should(
      "have.text",
      "Step 1 of 4 · Starting point",
    );
    cy.getBySel("token-template-door_app").should("contain.text", "Door app");
    cy.checkA11yAA();
  });

  it("shows an error with a retry when the catalog fails", () => {
    cy.stubApiError("GET", CATALOG, { statusCode: 500 });
    cy.mount(<ApiTokenDialog orgId={ORG_ID} onClose={cy.spy()} />);
    cy.getBySel("api-token-catalog-error").should(
      "contain.text",
      "Failed to load the permissions",
    );
    cy.stubApi("GET", CATALOG, { body: makeApiTokenCatalog() });
    cy.getBySel("api-token-catalog-error").contains("button", "Retry").click();
    cy.getBySel("token-templates").should("be.visible");
  });

  it("fills the grid from each template", () => {
    mountDialog();
    for (const template of makeApiTokenCatalog().templates) {
      cy.getBySel(`token-template-${template.key}`).click();
      for (const key of template.permissions) {
        const [resource, lvl] = key.split(":");
        if (lvl === "create")
          cy.getBySel("token-create-switch").should(
            "have.attr",
            "data-checked",
          );
        else level(resource, lvl).should("be.checked");
      }
      cy.getBySel("api-token-back").click();
    }
  });

  it("creates a door token from its template with the exact body", () => {
    cy.stubApi("POST", LIST, {
      body: makeApiTokenCreated({ name: "Door app" }),
      statusCode: 201,
      params: { org_id: ORG_ID },
    }).as("create");
    mountDialog();
    cy.getBySel("token-template-door_app").click();
    cy.getBySel("api-token-name-input").should("have.value", "Door app");
    cy.checkA11yAA();
    cy.getBySel("api-token-next").click();
    // The template's 90 days are filled in.
    cy.getBySel("token-expires")
      .findBySel("window-date")
      .should("have.value", "2027-03-24");
    cy.getBySel("token-ip-in").findBySel("ip-input").type("203.0.113.7{enter}");
    cy.getBySel("token-ip-in")
      .findBySel("ip-entry")
      .should("have.text", "203.0.113.7/32");
    cy.checkA11yAA();
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-summary-permission").then((items) => {
      expect([...items].map((i) => i.textContent)).to.deep.equal([
        "Meetups: read",
        "Guest list: read (included by Edit)",
        "Guest list: edit",
        "Guests: read",
        "Vants: read",
      ]);
    });
    cy.getBySel("token-warning").should("not.exist");
    cy.checkA11yAA();
    cy.getBySel("api-token-submit").should("have.text", "Create token").click();
    cy.wait("@create")
      .its("request.body")
      .should("deep.equal", {
        name: "Door app",
        permissions: ["meetups:read", "rsvps:edit", "guests:read", "bans:read"],
        not_before: null,
        expires_at: "2027-03-24T23:59:59.000Z",
        ip_filter: { in: ["203.0.113.7/32"], not_in: [] },
      });
    cy.getBySel("api-token-secret").should(
      "have.value",
      makeApiTokenCreated().secret,
    );
  });

  it("turns on what a permission needs and says so", () => {
    mountDialog();
    cy.getBySel("token-template-scratch").click();
    cy.getBySel("api-token-next").should("be.disabled");
    cy.getBySel("api-token-blocked").should(
      "have.text",
      "Give the token a name.",
    );
    cy.getBySel("api-token-name-input").type("Bot");
    cy.getBySel("api-token-blocked").should(
      "have.text",
      "Pick at least one permission.",
    );
    cy.getBySel("api-token-blocked")
      .invoke("attr", "id")
      .then((id) => {
        cy.getBySel("api-token-next").should(
          "have.attr",
          "aria-describedby",
          id,
        );
      });
    pickLevel("registrations", "edit");
    cy.getBySel("token-resource-registrations")
      .findBySel("token-resource-note")
      .should(
        "have.text",
        "Also turned on Guests: edit and Contact details: edit, which this needs.",
      );
    level("guests", "edit").should("be.checked");
    level("contact", "edit").should("be.checked");
    pickLevel("guests", "read");
    cy.getBySel("token-resource-guests")
      .findBySel("token-resource-note")
      .should(
        "have.text",
        "Also turned off Contact details: edit and Sign-up requests: edit, which needed this.",
      );
    level("registrations", "none").should("be.checked");
  });

  it("keeps the website form's permission alone", () => {
    mountDialog();
    cy.getBySel("token-template-scratch").click();
    pickLevel("meetups", "read");
    cy.getBySel("token-create-switch").click();
    level("meetups", "none").should("be.checked");
    cy.getBySel("token-resource-registrations")
      .findBySel("token-resource-note")
      .should(
        "have.text",
        "Turned off Meetups: read: the website form's permission cannot be combined with others.",
      );
  });

  it("asks a token with contact details to expire, and warns in the summary", () => {
    mountDialog();
    cy.getBySel("token-template-scratch").click();
    cy.getBySel("api-token-name-input").type("Bot");
    pickLevel("contact", "read");
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-expires")
      .findBySel("window-error")
      .should(
        "have.text",
        "A token with contact details must expire within 365 days.",
      );
    cy.getBySel("api-token-next").should("be.disabled");
    cy.getBySel("token-expires").findBySel("window-date").type("2027-01-31");
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-warning").should(
      "have.text",
      "This token can see the phone numbers and Instagram of every guest.",
    );
  });

  it("warns about no expiry and Edit from any IP", () => {
    mountDialog();
    cy.getBySel("token-template-scratch").click();
    cy.getBySel("api-token-name-input").type("Puerta");
    pickLevel("rsvps", "edit");
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-warning").then((items) => {
      expect([...items].map((i) => i.textContent)).to.deep.equal([
        "This token never expires.",
        "This token can change data from any IP address. Consider allowing only yours.",
      ]);
    });
  });

  it("refuses a range with host bits and suggests the network", () => {
    mountDialog();
    cy.getBySel("token-template-scratch").click();
    cy.getBySel("api-token-name-input").type("Cron");
    pickLevel("sync", "edit");
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-ip-not-in").findBySel("ip-input").type("10.0.0.5/24");
    cy.getBySel("token-ip-not-in").findBySel("ip-add").click();
    cy.getBySel("token-ip-not-in")
      .findBySel("ip-error")
      .should(
        "have.text",
        "That range has host bits. Did you mean 10.0.0.0/24?",
      );
    cy.getBySel("token-ip-not-in").findBySel("ip-entry").should("not.exist");
  });

  it("refuses a valid-from after the expiry", () => {
    mountDialog();
    cy.getBySel("token-template-scratch").click();
    cy.getBySel("api-token-name-input").type("Cron");
    pickLevel("sync", "edit");
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-not-before").findBySel("window-date").type("2027-02-01");
    cy.getBySel("token-expires").findBySel("window-date").type("2027-01-01");
    cy.getBySel("token-not-before")
      .findBySel("window-error")
      .should("have.text", "Valid from must be before the expiry.");
    cy.getBySel("api-token-next").should("be.disabled");
  });

  it("disables what the caller cannot grant", () => {
    mountDialog({
      catalog: makeApiTokenCatalog({ notGrantable: ["contact:edit"] }),
    });
    cy.getBySel("token-template-scratch").click();
    level("contact", "edit").should("be.disabled");
    level("registrations", "edit").should("be.disabled");
    level("registrations", "read").should("be.enabled");
    cy.getBySel("token-resource-contact")
      .findBySel("token-cannot-grant")
      .should("have.text", "Edit: You cannot grant this.");
  });

  it("asks before throwing away a started token", () => {
    mountDialog();
    cy.getBySel("token-template-door_app").click();
    cy.press(Cypress.Keyboard.Keys.ESC);
    cy.getBySel("api-token-discard-dialog").should("be.visible");
    cy.get("@onClose").should("not.have.been.called");
  });
});

describe("<ApiTokenDialog /> editing", () => {
  beforeEach(() => cy.viewport(1280, 900));

  const token = makeApiToken({
    name: "Puerta",
    permissions: ["meetups:read", "rsvps:edit"],
    expires_at: "2027-03-01T23:59:59Z",
    ip_filter: { in: ["10.0.0.0/8"], not_in: [] },
  });

  it("starts at the permissions with the token's data", () => {
    mountDialog({ token });
    cy.getBySel("api-token-step").should(
      "have.text",
      "Step 1 of 3 · Permissions",
    );
    cy.getBySel("api-token-name-input").should("have.value", "Puerta");
    level("rsvps", "edit").should("be.checked");
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-expires")
      .findBySel("window-date")
      .should("have.value", "2027-03-01");
    cy.getBySel("token-expires")
      .findBySel("window-time")
      .should("have.value", "");
  });

  it("sends only what changed, the lists whole", () => {
    cy.stubApi("PATCH", ONE, {
      body: token,
      params: { org_id: ORG_ID, token_id: token.id },
    }).as("update");
    mountDialog({ token });
    pickLevel("bans", "read");
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-ip-not-in")
      .findBySel("ip-input")
      .type("10.1.0.0/16{enter}");
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-submit").should("have.text", "Save").click();
    cy.wait("@update")
      .its("request.body")
      .should("deep.equal", {
        permissions: ["meetups:read", "rsvps:edit", "bans:read"],
        ip_filter: { in: ["10.0.0.0/8"], not_in: ["10.1.0.0/16"] },
      });
    cy.get("@onClose").should("have.been.calledOnce");
  });

  it("renames an expired token by sending only the name", () => {
    const expired = makeApiToken({
      name: "Vieja",
      permissions: ["contact:read"],
      expires_at: "2026-01-01T23:59:59Z",
    });
    cy.stubApi("PATCH", ONE, { body: expired }).as("update");
    mountDialog({ token: expired });
    cy.getBySel("api-token-name-input").clear();
    cy.getBySel("api-token-name-input").type("Vieja 2");
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-submit").click();
    cy.wait("@update")
      .its("request.body")
      .should("deep.equal", { name: "Vieja 2" });
  });

  it("does not save when nothing changed", () => {
    mountDialog({ token });
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-unchanged").should("have.text", "Nothing changed.");
    cy.getBySel("api-token-submit").should("be.disabled");
  });

  it("warns when an edit removes the website form's permission", () => {
    mountDialog({
      token: makeApiToken({ expires_at: "2027-03-01T23:59:59Z" }),
    });
    pickLevel("meetups", "read");
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-next").click();
    cy.getBySel("token-warning").should(
      "have.text",
      "The website form's permission is removed: the site's form stops working with this token.",
    );
  });
});

describe("<ApiTokenDialog /> on a phone", () => {
  beforeEach(() => cy.viewport(375, 812));

  it("fits every step", () => {
    mountDialog();
    cy.checkA11yAA();
    cy.getBySel("token-template-door_app").click();
    cy.getBySel("token-resource-rsvps")
      .findBySel("token-level")
      .should("be.visible");
    cy.checkA11yAA();
    cy.getBySel("api-token-next").click();
    cy.checkA11yAA();
    cy.getBySel("api-token-next").click();
    cy.getBySel("api-token-submit").scrollIntoView();
    cy.getBySel("api-token-submit").should("be.visible");
    cy.checkA11yAA();
  });
});

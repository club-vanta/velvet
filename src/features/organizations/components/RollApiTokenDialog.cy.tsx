import { formatDateTime } from "@/lib/format";
import { ORG_ID, makeApiToken, makeApiTokenCreated } from "@/tests/factories";
import { RollApiTokenDialog } from "./RollApiTokenDialog";

const ROLL = "/organizations/{org_id}/api-tokens/{token_id}/roll";

describe("<RollApiTokenDialog />", () => {
  function mountDialog(token = makeApiToken()) {
    cy.stubApi("GET", "/organizations/{org_id}/api-tokens", { body: [token] });
    cy.mount(
      <RollApiTokenDialog
        orgId={ORG_ID}
        token={token}
        onClose={cy.spy().as("onClose")}
      />,
    );
  }

  it("rolls with the chosen grace", () => {
    const rolled = makeApiTokenCreated({ secret: "vnt_" + "b".repeat(46) });
    cy.stubApi("POST", ROLL, {
      body: rolled,
      params: { org_id: ORG_ID, token_id: "tok-1" },
    }).as("rollToken");
    mountDialog();

    cy.getBySel("api-token-grace-value").should("have.text", "24 hours");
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
  });

  it("warns before a second roll in grace", () => {
    const prev = new Date(Date.now() + 3600_000).toISOString();
    mountDialog(makeApiToken({ prev_expires_at: prev }));
    cy.getBySel("api-token-roll-warning").should(
      "have.text",
      `The previous secret still works until ${formatDateTime(prev)}. Rolling again ends it now.`,
    );
    cy.checkA11yAA();
  });

  it("does not warn when the previous secret already ended", () => {
    mountDialog(makeApiToken({ prev_expires_at: "2026-01-01T00:00:00Z" }));
    cy.getBySel("api-token-roll-submit").should("be.visible");
    cy.getBySel("api-token-roll-warning").should("not.exist");
  });
});

import { ORG_ID, makeApiToken } from "@/tests/factories";
import { DeleteApiTokenDialog } from "./DeleteApiTokenDialog";

describe("<DeleteApiTokenDialog />", () => {
  it("says the token stops at once, then deletes it", () => {
    cy.stubApi("GET", "/organizations/{org_id}/api-tokens", { body: [] });
    cy.stubApi("DELETE", "/organizations/{org_id}/api-tokens/{token_id}", {
      body: undefined,
      statusCode: 204,
      params: { org_id: ORG_ID, token_id: "tok-1" },
    }).as("deleteToken");
    cy.mount(
      <DeleteApiTokenDialog
        orgId={ORG_ID}
        token={makeApiToken()}
        onClose={cy.spy().as("onClose")}
      />,
    );

    cy.getByRole("heading", { name: "Delete Sitio club-vanta.com?" }).should(
      "be.visible",
    );
    cy.getBySel("api-token-delete-body").should(
      "have.text",
      "It stops working right away, and it cannot be brought back.",
    );
    cy.getBySel("api-token-delete-confirm").click();
    cy.wait("@deleteToken");
    cy.get("@onClose").should("have.been.calledOnce");
  });

  it("stays open when deleting fails", () => {
    cy.stubApiError("DELETE", "/organizations/{org_id}/api-tokens/{token_id}", {
      statusCode: 500,
    }).as("deleteToken");
    cy.mount(
      <DeleteApiTokenDialog
        orgId={ORG_ID}
        token={makeApiToken()}
        onClose={cy.spy().as("onClose")}
      />,
    );
    cy.getBySel("api-token-delete-confirm").click();
    cy.wait("@deleteToken");
    cy.getBySel("api-token-delete-confirm").should("be.enabled");
    cy.get("@onClose").should("not.have.been.called");
  });
});

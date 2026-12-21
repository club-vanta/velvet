import { useLocation } from "react-router-dom";
import { useAuth } from "@/domain/session";
import {
  stubBrowser,
  fakeSubscription,
  ENDPOINT,
} from "../../../../cypress/support/push";
import { LogoutButton } from "./LogoutButton";

function SessionProbe() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  return (
    <>
      <output data-cy="user">{user?.username ?? "signed out"}</output>
      <output data-cy="pathname">{pathname}</output>
    </>
  );
}

describe("<LogoutButton />", () => {
  beforeEach(() => {
    cy.mount(
      <>
        <LogoutButton />
        <SessionProbe />
      </>,
      { as: "staff", path: "/meetups" },
    );
    cy.getBySel("user").should("have.text", "door");
  });

  it("signs out, forgets the token and goes to login", () => {
    cy.getByRole("button", { name: "Logout" }).click();
    cy.getBySel("user").should("have.text", "signed out");
    cy.getBySel("pathname").should("have.text", "/");
    cy.window()
      .its("localStorage")
      .invoke("getItem", "auth_token")
      .should("be.null");
  });

  it("deletes this device's subscription before signing out", () => {
    stubBrowser({ permission: "granted", subscription: fakeSubscription() });
    cy.stubApi("DELETE", "/push/subscriptions", {
      statusCode: 204,
      body: undefined,
    }).as("deleteSubscription");
    cy.getByRole("button", { name: "Logout" }).click();
    cy.wait("@deleteSubscription")
      .its("request.body")
      .should("deep.equal", { endpoint: ENDPOINT });
    cy.getBySel("user").should("have.text", "signed out");
  });

  it("still signs out when the delete fails", () => {
    stubBrowser({ permission: "granted", subscription: fakeSubscription() });
    cy.stubApiError("DELETE", "/push/subscriptions", { statusCode: 500 }).as(
      "deleteSubscription",
    );
    cy.getByRole("button", { name: "Logout" }).click();
    cy.wait("@deleteSubscription");
    cy.getBySel("user").should("have.text", "signed out");
    cy.getBySel("pathname").should("have.text", "/");
  });

  it("keeps its name when only the icon shows on phones", () => {
    cy.viewport(375, 812);
    cy.getByRole("button", { name: "Logout" }).should("be.visible");
    cy.checkA11yAA();
  });
});

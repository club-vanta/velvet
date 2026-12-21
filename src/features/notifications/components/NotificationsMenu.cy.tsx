import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { makePushConfig } from "@/tests/factories";
import {
  ELIGIBLE,
  ENDPOINT,
  fakeSubscription,
  stubBrowser,
} from "../../../../cypress/support/push";
import { NotificationsMenu } from "./NotificationsMenu";
import { PushOptInBanner } from "./PushOptInBanner";

function mount(config = ELIGIBLE) {
  toast.dismiss();
  cy.mount(
    <>
      <Toaster />
      <NotificationsMenu />
    </>,
    { as: "orgAdmin", pushConfig: config },
  );
}

function open() {
  cy.getBySel("shell-push-menu").click();
}

describe("<NotificationsMenu />", () => {
  it("is hidden when push is off or the user is not eligible", () => {
    stubBrowser();
    mount(makePushConfig({ enabled: true, public_key: ELIGIBLE.public_key }));
    cy.getBySel("shell-push-menu").should("not.exist");
  });

  it("on: shows the state and turns off", () => {
    stubBrowser({
      permission: "granted",
      subscription: fakeSubscription(),
    });
    cy.stubApi("PUT", "/push/subscriptions", {
      statusCode: 204,
      body: undefined,
    });
    cy.stubApi("DELETE", "/push/subscriptions", {
      statusCode: 204,
      body: undefined,
    }).as("deleteSubscription");
    mount();
    open();
    cy.getBySel("shell-push-state").should(
      "have.text",
      "Alerts on for this device",
    );
    cy.getBySel("shell-push-turn-off").click();
    cy.wait("@deleteSubscription")
      .its("request.body")
      .should("deep.equal", { endpoint: ENDPOINT });
    cy.contains("Alerts turned off on this device.");
    open();
    cy.getBySel("shell-push-state").should(
      "have.text",
      "Alerts off for this device",
    );
  });

  it("does not bring the banner back after turning alerts off", () => {
    localStorage.clear();
    stubBrowser({ permission: "granted", subscription: fakeSubscription() });
    cy.stubApi("PUT", "/push/subscriptions", {
      statusCode: 204,
      body: undefined,
    });
    cy.stubApi("DELETE", "/push/subscriptions", {
      statusCode: 204,
      body: undefined,
    }).as("deleteSubscription");
    toast.dismiss();
    cy.mount(
      <>
        <Toaster />
        <PushOptInBanner />
        <NotificationsMenu />
      </>,
      { as: "orgAdmin", pushConfig: ELIGIBLE },
    );
    open();
    cy.getBySel("shell-push-turn-off").click();
    cy.wait("@deleteSubscription");
    cy.contains("Alerts turned off on this device.");
    cy.getBySel("push-optin").should("not.exist");
  });

  it("off: turns on", () => {
    stubBrowser();
    cy.stubApi("PUT", "/push/subscriptions", {
      statusCode: 204,
      body: undefined,
    }).as("putSubscription");
    mount();
    open();
    cy.getBySel("shell-push-turn-on").should("have.text", "Turn on alerts");
    cy.getBySel("shell-push-turn-on").click();
    cy.wait("@putSubscription");
    open();
    cy.getBySel("shell-push-state").should(
      "have.text",
      "Alerts on for this device",
    );
  });

  it("denied: explains how to allow", () => {
    stubBrowser({ permission: "denied" });
    mount();
    open();
    cy.getBySel("shell-push-state").should(
      "have.text",
      "You blocked notifications for this site. To get alerts, allow them in your browser settings.",
    );
    cy.getBySel("shell-push-turn-on").should("not.exist");
  });

  it("unsupported: explains which browsers work", () => {
    stubBrowser({ support: "unsupported" });
    mount();
    open();
    cy.getBySel("shell-push-state").should(
      "have.text",
      "This browser cannot receive alerts. Try Chrome, Firefox or Edge, or on iPhone, Velvet on the Home Screen.",
    );
  });

  it("needs-install: explains the Home Screen steps", () => {
    stubBrowser({ support: "needs-install" });
    mount();
    open();
    cy.getBySel("shell-push-state").should(
      "contain.text",
      'tap Share, then "Add to Home Screen"',
    );
  });

  it("passes the accessibility audit", () => {
    stubBrowser();
    mount();
    open();
    cy.getBySel("shell-push-state").should("be.visible");
    cy.checkA11yAA();
  });
});

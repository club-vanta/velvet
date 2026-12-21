import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { USERS, makePushConfig } from "@/tests/factories";
import {
  ELIGIBLE,
  ENDPOINT,
  stubBrowser,
} from "../../../../cypress/support/push";
import { PushOptInBanner } from "./PushOptInBanner";

function mount(
  config = ELIGIBLE,
  as: "orgAdmin" | "staff" = "orgAdmin",
  lang: "en" | "es" = "en",
) {
  toast.dismiss();
  cy.mount(
    <>
      <Toaster />
      <PushOptInBanner />
    </>,
    { as, pushConfig: config, lang },
  );
}

describe("<PushOptInBanner />", () => {
  beforeEach(() => {
    // A clean slate for the "Not now" memory.
    localStorage.removeItem(`push_prompt_dismissed:${USERS.orgAdmin.id}`);
  });

  it("is hidden for staff (eligible false)", () => {
    stubBrowser();
    mount(
      makePushConfig({ enabled: true, public_key: ELIGIBLE.public_key }),
      "staff",
    );
    cy.getBySel("push-optin").should("not.exist");
  });

  it("is hidden when push is disabled", () => {
    stubBrowser();
    mount(makePushConfig({ eligible: true }));
    cy.getBySel("push-optin").should("not.exist");
  });

  it("asks an admin in Spanish and explains it is only for web sign-ups", () => {
    stubBrowser();
    mount(ELIGIBLE, "orgAdmin", "es");
    cy.getByRole("heading", { name: "Avisos de solicitudes nuevas" }).should(
      "be.visible",
    );
    cy.getBySel("push-optin").should(
      "contain.text",
      "cada vez que alguien se anota por la web",
    );
    cy.getBySel("push-optin-enable").should("have.text", "Activar avisos");
    cy.getBySel("push-optin-later").should("have.text", "Ahora no");
  });

  it("turns alerts on", () => {
    stubBrowser();
    cy.stubApi("PUT", "/push/subscriptions", {
      statusCode: 204,
      body: undefined,
    }).as("putSubscription");
    mount();
    cy.getBySel("push-optin-enable").click();
    cy.wait("@putSubscription")
      .its("request.body")
      .should("deep.equal", {
        endpoint: ENDPOINT,
        keys: { p256dh: "P-key", auth: "A-key" },
        lang: "en",
      });
    cy.contains(
      "Done: this device will get an alert when someone signs up on the website.",
    );
    cy.getBySel("push-optin").should("not.exist");
  });

  it("hides on Not now and stays hidden after a remount", () => {
    stubBrowser();
    mount();
    cy.getBySel("push-optin-later").click();
    cy.getBySel("push-optin").should("not.exist");
    cy.then(() => {
      expect(
        localStorage.getItem(`push_prompt_dismissed:${USERS.orgAdmin.id}`),
      ).to.match(/^\d+$/);
    });
    mount();
    cy.getBySel("push-optin").should("not.exist");
  });

  it("shows the iPhone steps when it needs install", () => {
    stubBrowser({ support: "needs-install" });
    mount();
    cy.getBySel("push-optin").should(
      "contain.text",
      "On iPhone, alerts only work with Velvet on the Home Screen",
    );
    cy.getBySel("push-optin-enable").should("not.exist");
    cy.getBySel("push-optin-later").should("be.visible");
  });

  it("is hidden when the permission is denied", () => {
    stubBrowser({ permission: "denied" });
    mount();
    cy.getBySel("push-optin").should("not.exist");
  });

  it("passes the accessibility audit", () => {
    stubBrowser();
    mount();
    cy.getBySel("push-optin").should("be.visible");
    cy.checkA11yAA();
  });

  it("fits a phone", () => {
    cy.viewport(375, 812);
    stubBrowser();
    mount();
    cy.getBySel("push-optin-enable").should("be.visible");
    cy.getBySel("push-optin-later").should("be.visible");
    cy.document().then((doc) => {
      expect(doc.documentElement.scrollWidth).to.be.lte(375);
    });
  });
});

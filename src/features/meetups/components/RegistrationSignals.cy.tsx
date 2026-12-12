import { makeRegistrationRequest } from "@/tests/factories";
import { RegistrationSignals } from "./RegistrationSignals";

const none = makeRegistrationRequest().signals;

describe("<RegistrationSignals />", () => {
  it("links a known guest to their profile", () => {
    cy.mount(<RegistrationSignals signals={{ ...none, guest_id: "g-9" }} />);
    cy.getBySel("signal-known-guest")
      .should("have.attr", "href", "/guests/g-9")
      .and("have.text", "Known guest");
  });

  it("flags a vanted phone and an RSVP", () => {
    cy.mount(
      <RegistrationSignals
        signals={{ ...none, guest_banned: true, already_rsvped: true }}
      />,
    );
    cy.getBySel("signal-banned").should("have.text", "Vanted");
    cy.getBySel("signal-rsvped").should("have.text", "Already on the list");
  });

  it("counts earlier requests and rejections", () => {
    cy.mount(
      <RegistrationSignals
        signals={{ ...none, previous_requests: 3, previous_rejected: 2 }}
      />,
    );
    cy.getBySel("signal-previous").should(
      "have.text",
      "Asked 3 times before (2 rejected)",
    );
  });

  it("says once, and leaves out zero rejections", () => {
    cy.mount(
      <RegistrationSignals signals={{ ...none, previous_requests: 1 }} />,
    );
    cy.getBySel("signal-previous").should("have.text", "Asked once before");
  });

  it("names another guest who has the request's Telegram", () => {
    cy.mount(
      <RegistrationSignals
        signals={{
          ...none,
          telegram_owner: { id: "g-7", displayname: "Luz" },
        }}
      />,
    );
    cy.getBySel("signal-telegram-owner")
      .should("have.attr", "href", "/guests/g-7")
      .and("have.text", "This Telegram belongs to another guest: Luz");
    cy.checkA11yAA();
  });

  it("shows nothing when nothing is known", () => {
    cy.mount(
      <div data-cy="signals-host">
        <RegistrationSignals signals={none} />
      </div>,
    );
    cy.getBySel("signals-host").should("be.empty");
  });
});

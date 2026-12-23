import {
  checkDialogA11y,
  stubGuestProfile,
  stubMeetupPage,
  stubRegistrationRequests,
  visitMeetup,
} from "../../support/routes/meetups";
import {
  makeMeetup,
  makeMeetupGuest,
  makeRegistrationRequest,
  type Schema,
} from "../../../src/tests/factories";

type Request = Schema<"RegistrationRequestOut">;

const MEETUP = makeMeetup({ id: "m-1", pending_requests_count: 2 });
const ACTION =
  "/organizations/{org_id}/meetups/{meetup_id}/registration-requests/{request_id}";
const NUBE = makeRegistrationRequest({ id: "req-1", alias: "Nube" });
const SOL = makeRegistrationRequest({
  id: "req-2",
  alias: "Sol",
  phone: "+5491166667777",
  created_at: "2026-09-26T18:00:00Z",
});
const decided = (request: Request, status: "approved" | "rejected") => ({
  ...request,
  status,
  decided_at: "2026-09-27T12:00:00Z",
  decided_by: { id: 2, username: "owner" },
  decided_by_id: 2,
});

function openRequests() {
  cy.getBySel("pending-requests-review").click();
  cy.location("search").should("eq", "?tab=requests");
  cy.wait("@requests");
}

describe("Sign-up requests", () => {
  context("as an org admin", () => {
    beforeEach(() => {
      cy.loginAs("orgAdmin");
      stubMeetupPage({ meetup: MEETUP });
      stubRegistrationRequests("m-1", [NUBE, SOL]);
      visitMeetup("m-1");
    });

    it("reviews the pending requests from the notice", () => {
      cy.getBySel("pending-requests-text").should(
        "have.text",
        "2 pending requests",
      );
      openRequests();
      cy.getBySel("meetup-tab-requests").should(
        "have.attr",
        "aria-selected",
        "true",
      );

      // Approve Nube: the list and the meetup come back with it approved.
      cy.stubApi("POST", `${ACTION}/approve`, {
        body: decided(NUBE, "approved"),
        params: { request_id: "req-1" },
      }).as("approve");
      stubRegistrationRequests("m-1", [decided(NUBE, "approved"), SOL]);
      stubMeetupPage({
        meetup: { ...MEETUP, pending_requests_count: 1 },
      });
      cy.getBySel("request-pending-req-1").findBySel("request-approve").click();
      cy.wait(["@approve", "@requests"]);

      // Reject Sol after confirming.
      cy.stubApi("POST", `${ACTION}/reject`, {
        body: decided(SOL, "rejected"),
        params: { request_id: "req-2" },
      }).as("reject");
      stubRegistrationRequests("m-1", [
        decided(NUBE, "approved"),
        decided(SOL, "rejected"),
      ]);
      stubMeetupPage({ meetup: { ...MEETUP, pending_requests_count: 0 } });
      cy.getBySel("request-pending-req-2").findBySel("request-reject").click();
      cy.getBySel("request-reject-dialog").findBySel("dialog-confirm").click();
      cy.wait(["@reject", "@requests", "@meetup"]);

      cy.getBySel("pending-requests-notice").should("not.exist");
      cy.getBySel("request-filter-approved").click();
      cy.getBySel("request-approved-req-1")
        .findBySel("whatsapp-button")
        .should("have.attr", "href")
        .and("match", /^https:\/\/wa\.me\/5491155551234\?text=/);
      cy.getBySel("request-approved-req-1")
        .findBySel("telegram-button")
        .should("have.attr", "href")
        .and("match", /^https:\/\/t\.me\/nube_tg\?text=/);
    });

    it("asks before replacing a saved Telegram, and shows another owner", () => {
      const REPLACING: Request = {
        ...NUBE,
        signals: {
          ...NUBE.signals,
          guest_id: "g-web",
          guest_telegram_username: "viejo_tg",
          telegram_owner: { id: "g-luz", displayname: "Luz" },
        },
      };
      stubRegistrationRequests("m-1", [REPLACING]);
      cy.stubApi("POST", `${ACTION}/approve`, {
        body: decided(NUBE, "approved"),
        params: { request_id: "req-1" },
      }).as("approve");
      openRequests();
      cy.getBySel("request-pending-req-1")
        .findBySel("signal-telegram-owner")
        .should("have.text", "This Telegram belongs to another guest: Luz");

      cy.getBySel("request-pending-req-1").findBySel("request-approve").click();
      cy.getBySel("request-telegram-conflict-dialog").should(
        "contain.text",
        "Nube says their Telegram is @nube_tg, but we have @viejo_tg saved. If you continue, it is replaced with @nube_tg.",
      );
      checkDialogA11y("request-telegram-conflict-dialog");
      cy.getBySel("request-telegram-conflict-dialog")
        .findBySel("dialog-confirm")
        .click();
      cy.wait("@approve");
    });

    it("opens straight on the requests from a link", () => {
      cy.visit("/meetups/m-1?tab=requests");
      cy.wait("@requests");
      cy.getBySel("request-pending-req-1").should("be.visible");
      cy.checkA11yAA();
    });

    it("goes back to the guests tab", () => {
      openRequests();
      cy.getBySel("meetup-tab-guests").click();
      cy.location("search").should("eq", "");
      cy.getBySel("requests-tab").should("not.exist");
    });

    context("on a phone", { viewportWidth: 375, viewportHeight: 812 }, () => {
      it("fits the requests on a narrow screen", () => {
        openRequests();
        cy.getBySel("request-pending-req-1").findBySel("request-approve");
        cy.document().then((doc) => {
          expect(doc.documentElement.scrollWidth).to.be.at.most(375);
        });
        cy.checkA11yAA();
      });
    });
  });

  context("as staff", () => {
    beforeEach(() => {
      cy.loginAs("staff");
      stubMeetupPage({ meetup: MEETUP });
      stubRegistrationRequests("m-1", [
        { ...NUBE, phone: null, telegram_username: null },
      ]);
      visitMeetup("m-1");
    });

    it("sees the requests but cannot decide or read phones or Telegram", () => {
      cy.getBySel("pending-requests-notice").should("not.exist");
      cy.getBySel("meetup-tab-requests-count").should("have.text", "2");
      cy.getBySel("meetup-tab-requests").click();
      cy.wait("@requests");
      cy.getBySel("request-pending-req-1").within(() => {
        cy.getBySel("request-phone")
          .findBySel("restricted-value")
          .should("have.text", "Hidden: Your role cannot see contact details");
        cy.getBySel("request-telegram")
          .findBySel("restricted-value")
          .should("have.text", "Hidden: Your role cannot see contact details");
        cy.getBySel("request-approve").should("not.exist");
        cy.getBySel("request-admin-decides").should("be.visible");
      });
    });
  });

  context("the guest profile", () => {
    const WEB = makeMeetupGuest({
      guest: {
        id: "g-web",
        displayname: "Nube",
        phone: "+5491155551234",
        telegram_username: "nube_tg",
      },
      rsvp: { source: "WEB" },
    });
    const MAZMO = makeMeetupGuest({
      guest: { id: "g-mazmo", displayname: "Luna", phone: "+5491144443333" },
    });
    const NO_PHONE = makeMeetupGuest({
      guest: { id: "g-none", displayname: "Mar", phone: null },
    });

    beforeEach(() => {
      cy.loginAs("orgAdmin");
      stubMeetupPage({ meetup: MEETUP, guests: [WEB, MAZMO, NO_PHONE] });
    });

    function openProfile(row: Schema<"MeetupGuestPublic">) {
      stubGuestProfile(row, [MEETUP]);
      cy.getBySel(`guest-row-${row.guest.id}`).findBySel("guest-name").click();
      cy.wait("@profileGuest");
    }

    it("offers WhatsApp and Telegram for a guest with both, from any source", () => {
      visitMeetup("m-1");
      openProfile(WEB);
      cy.getBySel("guest-profile-sheet")
        .findBySel("whatsapp-button")
        .should("have.attr", "href")
        .and("match", /^https:\/\/wa\.me\/5491155551234\?text=/);
      cy.getBySel("guest-profile-sheet")
        .findBySel("telegram-button")
        .should("have.attr", "href")
        .and("match", /^https:\/\/t\.me\/nube_tg\?text=/);
      checkDialogA11y("guest-profile-sheet");
    });

    it("offers WhatsApp for a Mazmo RSVP with a phone too", () => {
      visitMeetup("m-1");
      openProfile(MAZMO);
      cy.getBySel("guest-profile-sheet")
        .findBySel("whatsapp-button")
        .should("be.visible");
    });

    it("offers no WhatsApp to a banned guest", () => {
      const BANNED = makeMeetupGuest({
        guest: {
          id: "g-banned",
          displayname: "Sombra",
          phone: "+5491122220000",
          telegram_username: "sombra_tg",
          is_banned: true,
        },
      });
      stubMeetupPage({ meetup: MEETUP, guests: [BANNED] });
      visitMeetup("m-1");
      openProfile(BANNED);
      cy.getBySel("guest-profile-open-full").should("be.visible");
      cy.getBySel("whatsapp-button").should("not.exist");
      cy.getBySel("telegram-button").should("not.exist");
    });

    it("offers no WhatsApp once the meetup is finalized", () => {
      stubMeetupPage({
        meetup: { ...MEETUP, is_finalized: true },
        guests: [WEB],
      });
      visitMeetup("m-1");
      openProfile(WEB);
      cy.getBySel("guest-profile-open-full").should("be.visible");
      cy.getBySel("whatsapp-button").should("not.exist");
      cy.getBySel("telegram-button").should("not.exist");
    });

    it("offers no WhatsApp without a phone", () => {
      visitMeetup("m-1");
      openProfile(NO_PHONE);
      cy.getBySel("guest-profile-open-full").should("be.visible");
      cy.getBySel("whatsapp-button").should("not.exist");
      cy.getBySel("telegram-button").should("not.exist");
    });
  });
});

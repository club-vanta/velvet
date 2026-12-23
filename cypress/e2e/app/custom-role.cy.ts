import {
  makeGuest,
  makeMeetup,
  makeMeetupGuest,
  makeUserWithPermissions,
} from "../../../src/tests/factories";
import { stubDashboard } from "../../support/routes/dashboard";
import { stubGuestsPage } from "../../support/routes/guests";
import {
  stubMeetupList,
  stubMeetupPage,
  visitMeetup,
} from "../../support/routes/meetups";

// A custom role sees what its permissions allow, nothing more. The cashier
// mirrors the backend's "e2e-caja" seed: check-in and payments, without
// guest edits or meetup imports.
const CASHIER = makeUserWithPermissions(["door:checkin", "payments:manage"]);
// A role that only reads: no door work either.
const READER = makeUserWithPermissions([]);

const MEETUP = makeMeetup({ id: "m-1", requires_payment: true });
const OWES = makeMeetupGuest({
  guest: { id: "g-owes", displayname: "Owes", mazmo_handle: "owes" },
});
const IN = makeMeetupGuest({
  guest: { id: "g-in", displayname: "In", mazmo_handle: "in" },
  rsvp: { has_arrived: true, has_paid: true, arrival_order: 1 },
});

describe("A custom role", () => {
  it("lets a cashier collect and check in, without imports, edits or admin pages", () => {
    cy.loginAs("staff", { user: CASHIER });
    stubMeetupPage({ meetup: MEETUP, guests: [OWES, IN] });
    visitMeetup(MEETUP.id);

    cy.getBySel("meetup-add-walkin").should("be.visible");
    cy.getBySel("meetup-sync").should("not.exist");
    cy.getBySel("meetup-finalize").should("not.exist");
    cy.getBySel("guest-row-g-owes")
      .findBySel("guest-mark-paid")
      .should("be.visible");
    cy.getBySel("guest-row-g-in")
      .findBySel("guest-undo-payment")
      .should("be.visible");

    cy.getBySel("shell-sidebar-link-stats").should("not.exist");
    cy.getBySel("shell-sidebar-link-events").should("not.exist");
    cy.getBySel("shell-sidebar-link-organizations").should("not.exist");
  });

  it("hides new meetup from a role without meetups:import", () => {
    cy.loginAs("staff", { user: CASHIER });
    stubDashboard();
    cy.visit("/dashboard");
    cy.wait("@getMeetups");
    cy.getBySel("dashboard-new-meetup").should("not.exist");

    stubMeetupList([]);
    cy.visit("/meetups?new=1");
    cy.wait("@meetups");
    cy.getBySel("meetups-new").should("not.exist");
    cy.getBySel("meetups-empty").should("have.text", "No meetups yet.");
    cy.getByRole("dialog").should("not.exist");
  });

  it("hides add, refresh and edits from a role without guests:edit", () => {
    cy.loginAs("staff", { user: CASHIER });
    stubGuestsPage({ guests: [makeGuest({ id: "g-1", displayname: "Luna" })] });
    cy.visit("/guests");
    cy.wait("@getGuests");
    cy.getBySel("guests-add").should("not.exist");
    cy.getBySel("guests-refresh-mazmo").should("not.exist");
    cy.getBySel("guest-row-g-1").findBySel("guest-actions").click();
    cy.getBySel("guest-action-view").should("be.visible");
    cy.getBySel("guest-action-edit").should("not.exist");
    cy.getBySel("guest-action-unlink").should("not.exist");
  });

  it("offers no check-in, undo or walk-in without door:checkin", () => {
    cy.loginAs("staff", { user: READER });
    stubMeetupPage({
      meetup: { ...MEETUP, requires_payment: false },
      guests: [OWES, IN],
    });
    visitMeetup(MEETUP.id);
    cy.getBySel("meetup-toolbar").should("not.exist");
    cy.getBySel("guest-row-g-owes").should("be.visible");
    cy.getBySel("guest-check-in").should("not.exist");
    cy.getBySel("guest-undo-check-in").should("not.exist");
  });
});

import {
  makeMeetup,
  makeMembership,
  makeRegistrationRequest,
  makeUser,
} from "../../../src/tests/factories";
import {
  stubMeetupPage,
  stubRegistrationRequests,
} from "../../support/routes/meetups";

// The link inside a sign-up alert: `/meetups/<id>?tab=requests&org=<id>`.
describe("Opening a meetup from a sign-up alert", () => {
  beforeEach(() => {
    cy.loginAs("orgAdmin", {
      user: makeUser({
        id: 2,
        username: "owner",
        org_memberships: [
          makeMembership({ role: "ADMIN" }),
          makeMembership({
            org_id: "org-2",
            org_name: "Club Norte",
            role: "ADMIN",
          }),
        ],
      }),
    });
  });

  it("switches to the org of the link and shows its requests", () => {
    const meetup = makeMeetup({ id: "m-b", name: "Norte night" });
    stubMeetupPage({ meetup });
    stubRegistrationRequests("m-b", [
      makeRegistrationRequest({ id: "req-1", alias: "Nube" }),
    ]);

    // Club Vanta is the active org: the link names Club Norte.
    cy.visit("/meetups/m-b?tab=requests&org=org-2");

    cy.getBySel("shell-active-org").should("have.text", "Club Norte");
    cy.location("search").should("eq", "?tab=requests");
    cy.getBySel("meetup-tab-requests").should(
      "have.attr",
      "aria-selected",
      "true",
    );
    cy.contains("Nube").should("be.visible");
  });
});

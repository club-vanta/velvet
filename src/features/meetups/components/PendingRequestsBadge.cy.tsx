import { PendingRequestsBadge } from "./PendingRequestsBadge";

describe("<PendingRequestsBadge />", () => {
  it("links to the meetup's requests tab with the count", () => {
    cy.mount(<PendingRequestsBadge meetupId="m-1" count={2} />);
    cy.getByRole("link", { name: "2 pending (sign-up requests)" }).should(
      "have.attr",
      "href",
      "/meetups/m-1?tab=requests",
    );
    cy.getBySel("meetup-badge-requests").should(
      "have.text",
      "2 pending (sign-up requests)",
    );
    cy.checkA11yAA();
  });

  it("says one in the singular", () => {
    cy.mount(<PendingRequestsBadge meetupId="m-1" count={1} />, {
      lang: "es",
    });
    cy.getByRole("link", { name: "1 pendiente (solicitudes)" }).should(
      "be.visible",
    );
  });

  it("renders nothing when no request is pending", () => {
    cy.mount(<PendingRequestsBadge meetupId="m-1" count={0} />);
    cy.getBySel("meetup-badge-requests").should("not.exist");
  });

  it("reads in Spanish", () => {
    cy.mount(<PendingRequestsBadge meetupId="m-1" count={2} />, {
      lang: "es",
    });
    cy.getByRole("link", { name: "2 pendientes (solicitudes)" }).should(
      "be.visible",
    );
  });
});

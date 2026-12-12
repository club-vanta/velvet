import { PendingRequestsNotice } from "./PendingRequestsNotice";

describe("<PendingRequestsNotice />", () => {
  it("counts the pending requests and reviews them", () => {
    const onReview = cy.spy().as("onReview");
    cy.mount(<PendingRequestsNotice count={3} action={{ onReview }} />);
    cy.getBySel("pending-requests-notice").should(
      "have.text",
      "3 pending requests·Review",
    );
    cy.getBySel("pending-requests-text").should(
      "have.text",
      "3 pending requests",
    );
    cy.getByRole("button", { name: "Review" }).click();
    cy.get("@onReview").should("have.been.calledOnce");
    cy.checkA11yAA();
  });

  it("says one request in the singular", () => {
    cy.mount(
      <PendingRequestsNotice count={1} action={{ onReview: () => {} }} />,
    );
    cy.getBySel("pending-requests-text").should(
      "have.text",
      "1 pending request",
    );
  });

  it("links to the meetup's requests from elsewhere", () => {
    cy.mount(
      <PendingRequestsNotice
        count={2}
        action={{ to: "/meetups/m-1?tab=requests" }}
      />,
    );
    cy.getByRole("link", { name: "Review" }).should(
      "have.attr",
      "href",
      "/meetups/m-1?tab=requests",
    );
  });

  it("shows nothing with no pending requests", () => {
    cy.mount(
      <div data-cy="notice-host">
        <PendingRequestsNotice count={0} action={{ onReview: () => {} }} />
      </div>,
    );
    cy.getBySel("pending-requests-notice").should("not.exist");
  });

  it("speaks Spanish", () => {
    cy.mount(
      <PendingRequestsNotice count={3} action={{ onReview: () => {} }} />,
      {
        lang: "es",
      },
    );
    cy.getBySel("pending-requests-text").should(
      "have.text",
      "3 solicitudes pendientes",
    );
    cy.getBySel("pending-requests-review").should("have.text", "Revisar");
  });
});

import { GuestConflictNotice } from "./GuestConflictNotice";

function mount(canMerge: boolean) {
  cy.mount(
    <GuestConflictNotice
      guestId="g-1"
      otherGuestId="g-2"
      message="This number already belongs to another guest of this organization."
      canMerge={canMerge}
    />,
  );
}

describe("<GuestConflictNotice />", () => {
  beforeEach(() => mount(true));

  it("says why and links to the merge", () => {
    cy.getBySel("guest-conflict-notice").should(
      "have.text",
      "This number already belongs to another guest of this organization. Compare and merge",
    );
    cy.getBySel("guest-conflict-merge").should(
      "have.attr",
      "href",
      "/guests/g-1/merge?with=g-2",
    );
  });

  it("tells staff an admin can merge them, without a link", () => {
    mount(false);
    cy.getBySel("guest-conflict-notice").should(
      "have.text",
      "This number already belongs to another guest of this organization. Someone whose role can merge guests can merge them.",
    );
    cy.getBySel("guest-conflict-merge").should("not.exist");
  });

  it("has no accessibility violations", () => {
    cy.checkA11yAA();
  });
});

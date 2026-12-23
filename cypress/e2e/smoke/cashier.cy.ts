import { loginAsSeeded, seedBackend } from "../../support/smoke";

// Real backend: a custom role ("e2e-caja": door:checkin and payments:manage)
// collects the fee and checks the guest in without being an admin, and gets
// none of the tools its role lacks.
describe("Smoke: a cashier with a custom role", () => {
  it("records Sol's fee and checks her in, with no import or edit tools", () => {
    seedBackend().then(({ meetups }) => {
      const { id, guest_ids } = meetups.door;
      const sol = () => cy.getBySel(`guest-row-${guest_ids.sol}`);

      loginAsSeeded("cashier");
      cy.visit(`/meetups/${id}`);
      sol().findBySel("guest-mark-paid").click();
      cy.getBySel("mark-paid-dialog").findBySel("dialog-confirm").click();
      cy.getBySel("mark-paid-dialog").should("not.exist");
      sol().findBySel("guest-payment-status").should("contain.text", "Paid");
      sol().findBySel("guest-check-in").should("be.enabled").click();
      sol()
        .findBySel("guest-check-in-status")
        .should("contain.text", "✓ Checked in");

      cy.getBySel("meetup-add-walkin").should("be.visible");
      cy.getBySel("meetup-sync").should("not.exist");
      cy.getBySel("meetup-finalize").should("not.exist");

      cy.visit("/guests");
      cy.getBySel("guests-directory").should("be.visible");
      cy.getBySel("guests-add").should("not.exist");
      cy.getBySel("guests-refresh-mazmo").should("not.exist");

      cy.visit("/meetups");
      cy.getBySel("meetups-page").should("be.visible");
      cy.getBySel("meetups-new").should("not.exist");
    });
  });
});

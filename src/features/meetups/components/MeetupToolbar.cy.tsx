import { makeMeetup, makeSyncResponse } from "@/tests/factories";
import { MeetupToolbar } from "./MeetupToolbar";

const OPEN = makeMeetup({ id: "m-1", requires_payment: false });
const CLOSED = makeMeetup({
  id: "m-1",
  is_finalized: true,
  finalized_at: "2026-10-02T05:00:00Z",
});

const ADMIN = { canCheckIn: true, canImport: true, canManage: true };
const STAFF = { canCheckIn: true, canImport: true, canManage: false };

function mount(meetup = OPEN, can = ADMIN) {
  cy.mount(
    <div className="@container">
      <MeetupToolbar
        orgId="org-1"
        meetup={meetup}
        {...can}
        onAddWalkin={cy.spy().as("onAddWalkin")}
        onTogglePayment={cy.spy().as("onTogglePayment")}
        onFinalize={cy.spy().as("onFinalize")}
      />
    </div>,
  );
}

describe("<MeetupToolbar />", () => {
  it("gives admins every tool of an open meetup", () => {
    mount();
    cy.getBySel("meetup-add-walkin").click();
    cy.get("@onAddWalkin").should("have.been.calledOnce");
    cy.getBySel("meetup-payment-toggle")
      .should("have.text", "Enable payment")
      .click();
    cy.get("@onTogglePayment").should("have.been.calledOnce");
    cy.getBySel("meetup-finalize")
      .should("have.text", "Finalize meetup")
      .click();
    cy.get("@onFinalize").should("have.been.calledOnce");
    cy.checkA11yAA('[data-cy="meetup-toolbar"]');
  });

  it("gives staff only the door tools", () => {
    mount(OPEN, STAFF);
    cy.getBySel("meetup-sync").should("be.visible");
    cy.getBySel("meetup-add-walkin").should("be.visible");
    cy.getBySel("meetup-payment-toggle").should("not.exist");
    cy.getBySel("meetup-finalize").should("not.exist");
  });

  it("syncs the meetup and spins while it runs", () => {
    cy.stubApi("POST", "/organizations/{org_id}/meetups/{meetup_id}/sync", {
      body: makeSyncResponse(),
      params: { meetup_id: "m-1" },
      delay: 500,
    }).as("sync");
    mount();
    cy.getBySel("meetup-sync").click();
    cy.getBySel("meetup-sync").should("be.disabled");
    cy.wait("@sync");
    cy.getBySel("meetup-sync").should("be.enabled");
  });

  it("swaps the door tools for a note once finalized", () => {
    mount(CLOSED);
    cy.getBySel("meetup-finalized-note").should("be.visible");
    cy.getBySel("meetup-sync").should("not.exist");
    cy.getBySel("meetup-add-walkin").should("not.exist");
    cy.getBySel("meetup-payment-toggle").should("not.exist");
    cy.getBySel("meetup-finalize").should("have.text", "Reopen meetup");
  });

  it("shows staff the note on a finalized meetup, without reopen", () => {
    mount(CLOSED, STAFF);
    cy.getBySel("meetup-finalized-note").should("be.visible");
    cy.getBySel("meetup-finalize").should("not.exist");
  });

  it("leaves out sync without meetups:import and walk-in without door:checkin", () => {
    mount(OPEN, { ...STAFF, canImport: false });
    cy.getBySel("meetup-sync").should("not.exist");
    cy.getBySel("meetup-add-walkin").should("be.visible");
    mount(OPEN, { ...STAFF, canCheckIn: false });
    cy.getBySel("meetup-add-walkin").should("not.exist");
    cy.getBySel("meetup-sync").should("be.visible");
  });

  it("leaves out the band when an open meetup has no tool to show", () => {
    mount(OPEN, { canCheckIn: false, canImport: false, canManage: false });
    cy.getBySel("meetup-toolbar").should("not.exist");
  });
});

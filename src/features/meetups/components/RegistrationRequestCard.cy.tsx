import { formatDateTime } from "@/lib/format";
import { makeMeetup, makeRegistrationRequest } from "@/tests/factories";
import { approvalMessage } from "../lib/approvalMessage";
import { telegramUrl } from "../lib/telegram";
import { whatsAppUrl } from "../lib/whatsapp";
import { RegistrationRequestCard } from "./RegistrationRequestCard";

type Props = Parameters<typeof RegistrationRequestCard>[0];

const meetup = makeMeetup();
const pending = makeRegistrationRequest();
const approved = makeRegistrationRequest({
  status: "approved",
  decided_at: "2026-09-26T12:00:00Z",
  decided_by: { id: 2, username: "rami" },
  decided_by_id: 2,
  guest_id: "g-new",
});

function mountCard(props: Partial<Props> = {}) {
  cy.mount(
    <RegistrationRequestCard
      request={pending}
      meetup={meetup}
      canReview
      canSeeContact
      readOnly={false}
      deciding={null}
      marking={false}
      onApprove={cy.spy().as("onApprove")}
      onReject={cy.spy().as("onReject")}
      onMarkContacted={cy.spy().as("onMarkContacted")}
      {...props}
    />,
  );
}

describe("<RegistrationRequestCard />", () => {
  it("shows who asked, their phone, who referred them and when", () => {
    mountCard({ request: { ...pending, referred_by: "Luz" } });
    cy.getBySel("request-alias").should("have.text", "Nube");
    cy.getBySel("request-phone").should("have.text", "+5491155551234");
    cy.getBySel("request-telegram").should("have.text", "@nube_tg");
    cy.getBySel("request-referred-by").should("have.text", "Referred by Luz");
    cy.getBySel("request-date").should(
      "have.text",
      formatDateTime(pending.created_at),
    );
    cy.checkA11yAA();
  });

  it("leaves out the referral when there is none", () => {
    mountCard();
    cy.getBySel("request-referred-by").should("not.exist");
  });

  it("approves and rejects", () => {
    mountCard();
    cy.getBySel("request-approve").should("have.text", "Approve").click();
    cy.get("@onApprove").should("have.been.calledOnce");
    cy.getBySel("request-reject").should("have.text", "Reject").click();
    cy.get("@onReject").should("have.been.calledOnce");
  });

  it("says which decision is in flight and blocks the other", () => {
    mountCard({ deciding: "approve" });
    cy.getBySel("request-approve")
      .should("have.text", "Approving…")
      .and("be.disabled");
    cy.getBySel("request-reject").should("be.disabled");
  });

  it("explains why a vanted phone cannot be approved", () => {
    mountCard({
      request: makeRegistrationRequest({
        signals: { ...pending.signals, guest_banned: true },
      }),
    });
    cy.getBySel("request-approve-hint").should(
      "have.text",
      "Lift the ban before approving.",
    );
    cy.getBySel("request-approve-hint")
      .invoke("attr", "id")
      .then((id) => {
        cy.getBySel("request-approve")
          .should("be.disabled")
          .and("have.attr", "aria-describedby", id);
      });
    cy.getBySel("request-reject").should("be.enabled");
  });

  it("staff sees no phone, no Telegram and no buttons", () => {
    mountCard({
      canReview: false,
      canSeeContact: false,
      request: { ...pending, phone: null, telegram_username: null },
    });
    cy.getBySel("request-phone").within(() => {
      cy.getBySel("restricted-value").should(
        "have.text",
        "Hidden: Your role cannot see contact details",
      );
    });
    cy.getBySel("request-telegram").within(() => {
      cy.getBySel("restricted-value").should(
        "have.text",
        "Hidden: Your role cannot see contact details",
      );
    });
    cy.getBySel("request-approve").should("not.exist");
    cy.getBySel("request-reject").should("not.exist");
    cy.getBySel("request-admin-decides").should(
      "have.text",
      "Someone with permission to review requests approves or rejects.",
    );
  });

  it("offers WhatsApp and Telegram and marks a request as contacted", () => {
    const message = approvalMessage({
      alias: "Nube",
      meetupName: meetup.name,
      date: meetup.date,
    });
    mountCard({ request: approved });
    cy.getBySel("request-decided").should("have.text", "Approved by rami");
    cy.getBySel("whatsapp-button")
      .should("have.attr", "href", whatsAppUrl(approved.phone!, message))
      .and("contain.text", "Write on WhatsApp");
    cy.getBySel("telegram-button")
      .should("have.attr", "href", telegramUrl("nube_tg", message))
      .and("contain.text", "Write on Telegram");
    cy.getBySel("request-mark-contacted")
      .should("have.text", "I wrote to them")
      .click();
    cy.get("@onMarkContacted").should("have.been.calledOnce");
  });

  it("shows who wrote, and offers to write again", () => {
    mountCard({
      request: {
        ...approved,
        contacted_at: "2026-09-26T21:30:00Z",
        contacted_by: { id: 2, username: "rami" },
      },
    });
    cy.getBySel("request-contacted").should(
      "have.text",
      `rami wrote to them, ${formatDateTime("2026-09-26T21:30:00Z")}`,
    );
    cy.getBySel("request-mark-contacted").should("not.exist");
    cy.getBySel("whatsapp-button").should(
      "contain.text",
      "Write again on WhatsApp",
    );
    cy.getBySel("telegram-button").should(
      "contain.text",
      "Write again on Telegram",
    );
  });

  it("names the API token that decided and wrote", () => {
    mountCard({
      request: {
        ...approved,
        decided_by_id: null,
        decided_by: null,
        decided_by_token: { id: "tok-1", name: "Bot" },
        contacted_at: "2026-09-26T21:30:00Z",
        contacted_by: null,
        contacted_by_token: { id: "tok-1", name: "Bot" },
      },
    });
    cy.getBySel("request-decided").should(
      "have.text",
      "Approved by Bot (API token)",
    );
    cy.getBySel("request-contacted").should(
      "contain.text",
      "Bot (API token) wrote to them",
    );
  });

  it("finalized meetup is read-only", () => {
    mountCard({ readOnly: true });
    cy.getBySel("request-approve").should("not.exist");
    cy.getBySel("request-reject").should("not.exist");
    cy.getBySel("request-admin-decides").should("not.exist");
  });

  it("finalized meetup offers no chat buttons or contacted mark", () => {
    mountCard({ readOnly: true, request: approved });
    cy.getBySel("request-decided").should("have.text", "Approved by rami");
    cy.getBySel("whatsapp-button").should("not.exist");
    cy.getBySel("telegram-button").should("not.exist");
    cy.getBySel("request-mark-contacted").should("not.exist");
  });

  it("offers no chat buttons once the approved guest is vanted", () => {
    mountCard({
      request: {
        ...approved,
        signals: { ...approved.signals, guest_banned: true },
      },
    });
    cy.getBySel("request-decided").should("have.text", "Approved by rami");
    cy.getBySel("whatsapp-button").should("not.exist");
    cy.getBySel("telegram-button").should("not.exist");
    cy.getBySel("request-mark-contacted").should("not.exist");
  });
});

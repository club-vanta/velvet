import {
  ORG_ID,
  makeMeetup,
  makeRegistrationRequest,
  type Schema,
} from "@/tests/factories";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { RegistrationRequestsTab } from "./RegistrationRequestsTab";

type Request = Schema<"RegistrationRequestOut">;

const LIST =
  "/organizations/{org_id}/meetups/{meetup_id}/registration-requests";
const ACTION = `${LIST}/{request_id}`;
const meetup = makeMeetup();
const nube = makeRegistrationRequest();
const sol = makeRegistrationRequest({
  id: "req-2",
  alias: "Sol",
  created_at: "2026-09-26T18:00:00Z",
});
const approvedNube: Request = {
  ...nube,
  status: "approved",
  decided_at: "2026-09-27T12:00:00Z",
  decided_by: { id: 2, username: "owner" },
  decided_by_id: 2,
  guest_id: "g-new",
};

function stubList(requests: Request[], delay?: number) {
  cy.stubApi("GET", LIST, {
    body: requests,
    params: { org_id: ORG_ID, meetup_id: meetup.id },
    delay,
  }).as("getRequests");
}

function mountTab(
  as: "orgAdmin" | "staff" = "orgAdmin",
  m: Schema<"MeetupPublic"> = meetup,
) {
  toast.dismiss();
  cy.mount(
    <>
      <Toaster />
      <RegistrationRequestsTab orgId={ORG_ID} meetup={m} />
    </>,
    { as },
  );
}

describe("<RegistrationRequestsTab />", () => {
  it("shows placeholders while loading", () => {
    stubList([nube], 300);
    mountTab();
    cy.getBySel("requests-loading").should("be.visible");
    cy.wait("@getRequests");
    cy.getBySel("requests-loading").should("not.exist");
    cy.getBySel("request-pending-req-1").should("be.visible");
  });

  it("shows an error with a retry", () => {
    cy.stubApiError("GET", LIST, { statusCode: 500 }).as("getRequests");
    mountTab();
    cy.getBySel("requests-error").should(
      "contain.text",
      "Failed to load the sign-up requests",
    );
    stubList([nube]);
    cy.getBySel("requests-error").within(() => cy.getBySel("retry").click());
    cy.getBySel("request-pending-req-1").should("be.visible");
  });

  it("says when the meetup has no requests", () => {
    stubList([]);
    mountTab();
    cy.getBySel("requests-empty").should(
      "have.text",
      "No sign-up requests for this meetup yet.",
    );
    cy.getBySel("request-filter-pending").should("not.exist");
  });

  it("filters and counts", () => {
    const rejected = makeRegistrationRequest({
      id: "req-3",
      status: "rejected",
    });
    stubList([sol, approvedNube, nube, rejected]);
    mountTab();
    cy.wait("@getRequests");

    cy.getBySel("request-filter-pending")
      .should("have.attr", "aria-pressed", "true")
      .find('[data-cy="request-filter-count"]')
      .should("have.text", "2");
    cy.getBySel("request-filter-approved")
      .find('[data-cy="request-filter-count"]')
      .should("have.text", "1");
    cy.getBySel("request-filter-expired").should("not.exist");
    // Pending: oldest first.
    cy.getBySel("requests-list")
      .find('[data-cy="request-alias"]')
      .then((els) => [...els].map((el) => el.textContent))
      .should("deep.equal", ["Nube", "Sol"]);

    cy.getBySel("request-filter-rejected").click();
    cy.getBySelLike("request-rejected-").should("have.length", 1);
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("requests-to-contact").within(() => {
      cy.getBySel("request-approved-req-1").should("be.visible");
    });
    cy.getBySel("requests-contacted").should("not.exist");
  });

  it("approves and offers WhatsApp and Telegram", () => {
    stubList([nube]);
    cy.stubApi("POST", `${ACTION}/approve`, {
      body: approvedNube,
      params: { request_id: "req-1" },
    }).as("approve");
    mountTab();
    cy.wait("@getRequests");
    stubList([approvedNube]);

    cy.getBySel("request-approve").click();
    cy.wait("@approve");
    cy.wait("@getRequests");
    cy.getBySel("requests-filter-empty").should("be.visible");
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("request-approved-req-1").within(() => {
      cy.getBySel("whatsapp-button").should("be.visible");
      cy.getBySel("telegram-button").should("be.visible");
    });
  });

  describe("when approving would replace a saved Telegram", () => {
    const replacing: Request = {
      ...nube,
      signals: { ...nube.signals, guest_telegram_username: "viejo_tg" },
    };

    beforeEach(() => {
      stubList([replacing]);
      cy.stubApi("POST", `${ACTION}/approve`, {
        body: approvedNube,
        params: { request_id: "req-1" },
      }).as("approve");
      mountTab();
      cy.wait("@getRequests");
      cy.getBySel("request-approve").click();
    });

    it("asks first, and approves on Continue", () => {
      cy.getBySel("request-telegram-conflict-dialog")
        .should(
          "contain.text",
          "Nube says their Telegram is @nube_tg, but we have @viejo_tg saved. If you continue, it is replaced with @nube_tg.",
        )
        .within(() =>
          cy.getBySel("dialog-confirm").should("have.text", "Continue").click(),
        );
      cy.wait("@approve");
      cy.getBySel("request-telegram-conflict-dialog").should("not.exist");
    });

    it("approves nothing on Cancel", () => {
      cy.getBySel("request-telegram-conflict-dialog").within(() =>
        cy.getBySel("dialog-cancel").click(),
      );
      cy.getBySel("request-telegram-conflict-dialog").should("not.exist");
      cy.get("@approve.all").should("have.length", 0);
    });
  });

  it("closes the Telegram question and explains when the approval fails", () => {
    stubList([
      {
        ...nube,
        signals: { ...nube.signals, guest_telegram_username: "viejo_tg" },
      },
    ]);
    cy.stubApiError("POST", `${ACTION}/approve`, {
      statusCode: 409,
      detail: "guest_banned",
    }).as("approve");
    mountTab();
    cy.wait("@getRequests");
    cy.getBySel("request-approve").click();
    cy.getBySel("request-telegram-conflict-dialog")
      .findBySel("dialog-confirm")
      .click();
    cy.wait("@approve");
    cy.getBySel("request-telegram-conflict-dialog").should("not.exist");
    cy.get("[data-sonner-toast][data-type='error'] [data-title]").should(
      "have.text",
      "This phone belongs to a vanted guest. Lift the ban before approving.",
    );
    cy.wait("@getRequests");
  });

  it("approves without asking when the guest has no Telegram saved", () => {
    stubList([nube]);
    cy.stubApi("POST", `${ACTION}/approve`, {
      body: approvedNube,
      params: { request_id: "req-1" },
    }).as("approve");
    mountTab();
    cy.wait("@getRequests");
    cy.getBySel("request-approve").click();
    cy.wait("@approve");
    cy.getBySel("request-telegram-conflict-dialog").should("not.exist");
  });

  it("marks a request as contacted", () => {
    stubList([approvedNube]);
    cy.stubApi("POST", `${ACTION}/contacted`, {
      body: {
        ...approvedNube,
        contacted_at: "2026-09-27T21:30:00Z",
        contacted_by: { id: 2, username: "owner" },
      },
      params: { request_id: "req-1" },
    }).as("contacted");
    mountTab();
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("request-mark-contacted").click();
    cy.wait("@contacted").its("request.body").should("be.empty");
  });

  it("rejects after confirming", () => {
    stubList([nube]);
    cy.stubApi("POST", `${ACTION}/reject`, {
      body: { ...nube, status: "rejected" },
      params: { request_id: "req-1" },
    }).as("reject");
    mountTab();
    cy.getBySel("request-reject").click();
    cy.getBySel("request-reject-dialog")
      .should("contain.text", "Reject Nube's request? They won't be notified.")
      .within(() => cy.getBySel("dialog-confirm").click());
    cy.wait("@reject");
    cy.getBySel("request-reject-dialog").should("not.exist");
  });

  it("says when another admin already decided", () => {
    stubList([nube]);
    cy.stubApiError("POST", `${ACTION}/approve`, {
      statusCode: 409,
      detail: "already_decided",
    }).as("approve");
    mountTab();
    cy.wait("@getRequests");
    stubList([{ ...approvedNube, decided_by: { id: 9, username: "mar" } }]);
    cy.getBySel("request-approve").click();
    cy.wait("@approve");
    cy.get("[data-sonner-toast][data-type='error'] [data-title]").should(
      "have.text",
      "Another admin already decided this request.",
    );
    cy.wait("@getRequests");
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("request-decided").should("have.text", "Approved by mar");
  });

  it("keeps a request busy while another one is being approved", () => {
    stubList([nube, sol]);
    cy.stubApi("POST", `${ACTION}/approve`, {
      body: approvedNube,
      delay: 800,
    }).as("approve");
    mountTab();
    cy.wait("@getRequests");
    cy.getBySel("request-pending-req-1").within(() =>
      cy.getBySel("request-approve").click(),
    );
    cy.getBySel("request-pending-req-2").within(() =>
      cy.getBySel("request-approve").click(),
    );
    cy.getBySel("request-pending-req-1").within(() => {
      cy.getBySel("request-approve")
        .should("be.disabled")
        .and("have.text", "Approving…");
      cy.getBySel("request-reject").should("be.disabled");
    });
    cy.getBySel("request-pending-req-2")
      .findBySel("request-approve")
      .should("be.disabled");
    cy.wait(["@approve", "@approve"]);
  });

  it("says when the request failed for another reason, and keeps the list", () => {
    stubList([nube]);
    cy.stubApiError("POST", `${ACTION}/approve`, {
      statusCode: 500,
      detail: "Database unavailable",
    }).as("approve");
    mountTab();
    cy.wait("@getRequests");
    cy.getBySel("request-approve").click();
    cy.wait("@approve");
    cy.get("[data-sonner-toast][data-type='error'] [data-title]").should(
      "have.text",
      "Database unavailable",
    );
    cy.getBySel("request-approve").should("be.enabled");
    cy.get("@getRequests.all").should("have.length", 1);
  });

  it("says when the meetup was finalized before the contact was recorded", () => {
    stubList([approvedNube]);
    cy.stubApiError("POST", `${ACTION}/contacted`, {
      statusCode: 409,
      detail: "meetup_finalized",
    }).as("contacted");
    mountTab();
    cy.wait("@getRequests");
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("request-mark-contacted").click();
    cy.wait("@contacted");
    cy.get("[data-sonner-toast][data-type='error'] [data-title]").should(
      "have.text",
      "The meetup is finalized: its requests can no longer change.",
    );
    cy.wait("@getRequests");
  });

  it("says when the request is no longer approved", () => {
    stubList([approvedNube]);
    cy.stubApiError("POST", `${ACTION}/contacted`, {
      statusCode: 409,
      detail: "not_approved",
    }).as("contacted");
    mountTab();
    cy.wait("@getRequests");
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("request-mark-contacted").click();
    cy.wait("@contacted");
    cy.get("[data-sonner-toast][data-type='error'] [data-title]").should(
      "have.text",
      "This request is no longer approved.",
    );
    cy.wait("@getRequests");
  });

  it("nests the cards under the approved groups' headings", () => {
    stubList([approvedNube]);
    mountTab();
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("requests-to-contact")
      .findBySel("request-alias")
      .should("match", "h4");
  });

  it("staff sees the requests without phones or buttons", () => {
    stubList([{ ...nube, phone: null }]);
    mountTab("staff");
    cy.getBySel("request-pending-req-1").within(() => {
      cy.getBySel("restricted-value").should("be.visible");
      cy.getBySel("request-approve").should("not.exist");
    });
  });

  it("shows the tab history on a finalized meetup", () => {
    const expired = makeRegistrationRequest({ id: "req-4", status: "expired" });
    stubList([approvedNube, expired]);
    mountTab("orgAdmin", makeMeetup({ is_finalized: true }));
    cy.getBySel("requests-read-only").should(
      "have.text",
      "The meetup is finalized: its requests are read only.",
    );
    cy.getBySel("request-filter-expired").click();
    cy.getBySel("request-expired-req-4").should("be.visible");
    cy.getBySel("request-filter-approved").click();
    cy.getBySel("request-approved-req-1").should("be.visible");
    cy.getBySel("request-mark-contacted").should("not.exist");
    cy.getBySel("whatsapp-button").should("not.exist");
    cy.checkA11yAA();
  });
});

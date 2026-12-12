import { useLocation } from "react-router-dom";
import { Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import type { Role } from "@/tests/factories";
import { makeGuest } from "@/tests/factories";
import { MergeGuestsRoute } from "./MergeGuestsRoute";

const WEB = makeGuest({
  id: "g-1",
  displayname: "Luna",
  mazmo_handle: null,
  mazmo_user_id: null,
  phone: "+5491155551234",
});
const MAZMO = makeGuest({
  id: "g-2",
  displayname: "Luna Mazmo",
  mazmo_handle: "luna",
  mazmo_user_id: 1001,
});
const PEREZ = makeGuest({
  id: "g-perez",
  displayname: "Ana Perez",
  mazmo_handle: "aperez",
  mazmo_user_id: 3003,
});

function Location() {
  const { pathname, search } = useLocation();
  return <span data-cy="location">{pathname + search}</span>;
}

function stubGuest(guest: typeof WEB) {
  cy.stubApi("GET", "/organizations/{org_id}/guests/{guest_id}", {
    body: guest,
    params: { guest_id: guest.id },
  });
}

function mount(path: string, as: Role = "orgAdmin") {
  toast.dismiss();
  cy.mount(
    <>
      <Toaster />
      <Location />
      <Routes>
        <Route path="/guests/:guestId/merge" element={<MergeGuestsRoute />} />
        <Route path="/guests/:guestId" element={<span data-cy="profile" />} />
      </Routes>
    </>,
    { as, path },
  );
}

const MERGE = "/organizations/{org_id}/guests/{keep_id}/merge";

describe("<MergeGuestsRoute />", () => {
  it("merges and opens the guest that stays", () => {
    stubGuest(WEB);
    stubGuest(MAZMO);
    cy.stubApi("POST", MERGE, {
      body: { ...WEB, mazmo_handle: "luna", mazmo_user_id: 1001 },
      params: { keep_id: "g-1" },
    }).as("merge");
    mount("/guests/g-1/merge?with=g-2");

    cy.getBySel("merge-result-mazmo").should("have.text", "@luna");
    cy.getBySel("merge-confirm").click();

    cy.wait("@merge")
      .its("request.body")
      .should("deep.equal", { absorb_id: "g-2" });
    cy.getBySel("location").should("have.text", "/guests/g-1");
  });

  it("swaps which guest stays", () => {
    stubGuest(WEB);
    stubGuest(MAZMO);
    mount("/guests/g-1/merge?with=g-2");

    cy.getBySel("merge-keep-name").should("have.text", "Luna");
    cy.getBySel("merge-swap").click();
    cy.getBySel("location").should("have.text", "/guests/g-2/merge?with=g-1");
    cy.getBySel("merge-keep-name").should("have.text", "Luna Mazmo");
  });

  it("picks the other guest by search", () => {
    stubGuest(WEB);
    stubGuest(PEREZ);
    cy.stubApi("GET", "/organizations/{org_id}/guests/", {
      body: { total: 3, guests: [WEB, MAZMO, PEREZ] },
    });
    mount("/guests/g-1/merge");

    cy.getBySel("merge-candidate-g-2").should("exist");
    cy.getBySel("merge-candidate-g-1").should("not.exist");
    cy.getBySel("merge-search").type("perez");
    cy.getBySel("merge-candidate-g-2").should("not.exist");
    cy.getBySel("merge-candidate-g-perez").click();
    cy.getBySel("location").should(
      "have.text",
      "/guests/g-1/merge?with=g-perez",
    );
    cy.getBySel("merge-absorb-name").should("have.text", "Ana Perez");
  });

  it("shows the backend conflict", () => {
    stubGuest(WEB);
    stubGuest(MAZMO);
    cy.stubApiError("POST", MERGE, {
      statusCode: 409,
      detail: { code: "merge_conflict", field: "phone" },
    }).as("merge");
    mount("/guests/g-1/merge?with=g-2");

    cy.getBySel("merge-confirm").click();
    cy.wait("@merge");
    cy.get('[data-sonner-toast][data-type="error"] [data-title]').should(
      "have.text",
      "Both guests have different phones. Edit one first.",
    );
    cy.getBySel("location").should("have.text", "/guests/g-1/merge?with=g-2");
  });

  it("tells staff that only admins merge", () => {
    mount("/guests/g-1/merge?with=g-2", "staff");

    cy.getBySel("merge-admin-only").should(
      "have.text",
      "Only an admin of this organization can merge guests.",
    );
    cy.getBySel("merge-picker").should("not.exist");
    cy.getBySel("merge-confirm").should("not.exist");
  });

  it("says when the other guest does not exist", () => {
    stubGuest(WEB);
    cy.stubApiError("GET", "/organizations/{org_id}/guests/{guest_id}", {
      statusCode: 404,
      params: { guest_id: "g-x" },
    });
    mount("/guests/g-1/merge?with=g-x");

    cy.getBySel("guest-profile-unavailable").should("exist");
    cy.getBySel("merge-confirm").should("not.exist");
  });

  it("has no accessibility violations", () => {
    stubGuest(WEB);
    stubGuest(MAZMO);
    mount("/guests/g-1/merge?with=g-2");
    cy.getBySel("merge-comparison").should("exist");
    cy.checkA11yAA();
  });
});

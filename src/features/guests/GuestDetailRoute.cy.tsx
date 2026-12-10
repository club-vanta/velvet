import { useEffect } from "react";
import {
  useLocation,
  useNavigate,
  type NavigateFunction,
} from "react-router-dom";
import { Route, Routes } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { organizationsKey } from "@/api/queryKeys";
import { useOrg } from "@/domain/session";
import {
  makeGuest,
  makeGuestMeetups,
  makeNameHistory,
  makeOrg,
} from "@/tests/factories";
import { GuestDetailRoute } from "./GuestDetailRoute";

const ANA = makeGuest({ id: "g-ana", displayname: "Ana" });
const BEA = makeGuest({ id: "g-bea", displayname: "Bea" });

// Hands the router's navigate to the test, to stand in for browser Back or
// Forward: an in-app navigation that keeps the route element mounted.
function CaptureNavigate({
  onReady,
}: {
  onReady: (navigate: NavigateFunction) => void;
}) {
  const navigate = useNavigate();
  useEffect(() => {
    onReady(navigate);
  }, [navigate, onReady]);
  return null;
}

function LocationProbe() {
  return <span data-cy="pathname">{useLocation().pathname}</span>;
}

// Stands in for the org switcher: lists a second org, then makes it active.
function SwitchOrgButton() {
  const queryClient = useQueryClient();
  const { setActiveOrg } = useOrg();
  return (
    <button
      data-cy="switch-org"
      onClick={() => {
        queryClient.setQueryData(organizationsKey, {
          total: 2,
          organizations: [makeOrg(), makeOrg({ id: "org-2", name: "Other" })],
        });
        setActiveOrg({ org_id: "org-2", org_name: "Other", role: "ADMIN" });
      }}
    >
      switch
    </button>
  );
}

function stubGuestPage(guest = ANA) {
  cy.stubApi("GET", "/organizations/{org_id}/guests/{guest_id}", {
    body: guest,
    params: { guest_id: guest.id },
  });
  cy.stubApi(
    "GET",
    "/organizations/{org_id}/guests/{guest_id}/displayname-history",
    { body: makeNameHistory() },
  );
  cy.stubApi("GET", "/organizations/{org_id}/guests/{guest_id}/meetups", {
    body: makeGuestMeetups(),
  });
  cy.stubApi("GET", "/organizations/{org_id}/guests/banned", {
    body: { total: 0, guests: [] },
  });
}

describe("<GuestDetailRoute />", () => {
  it("closes a dialog left open for the previous guest", () => {
    stubGuestPage(ANA);
    stubGuestPage(BEA);
    let navigate: NavigateFunction | undefined;
    cy.mount(
      <>
        <CaptureNavigate onReady={(n) => (navigate = n)} />
        <GuestDetailRoute />
      </>,
      { as: "orgAdmin", path: "/guests/g-ana", route: "/guests/:guestId" },
    );

    cy.getByRole("heading", { name: "Ana" }).should("be.visible");
    cy.getBySel("guest-profile-edit").click();
    cy.getBySel("edit-guest-displayname").should("have.value", "Ana");

    cy.then(() => navigate?.("/guests/g-bea"));
    cy.getByRole("heading", { name: "Bea" }).should("be.visible");
    cy.getBySel("edit-guest-dialog").should("not.exist");
  });

  it("goes back to the guest list when the active org changes", () => {
    stubGuestPage();
    cy.mount(
      <>
        <LocationProbe />
        <SwitchOrgButton />
        <Routes>
          <Route path="/guests" element={<span data-cy="guest-list" />} />
          <Route path="/guests/:guestId" element={<GuestDetailRoute />} />
        </Routes>
      </>,
      { as: "siteAdmin", path: "/guests/g-ana" },
    );

    cy.getByRole("heading", { name: "Ana" }).should("be.visible");
    cy.getBySel("pathname").should("have.text", "/guests/g-ana");
    cy.getBySel("switch-org").click();
    cy.getBySel("pathname").should("have.text", "/guests");
    cy.getBySel("guest-list").should("exist");
  });

  it("stays on the page while the org loads", () => {
    stubGuestPage();
    // A site admin has no active org until the org list arrives.
    cy.mount(
      <>
        <LocationProbe />
        <GuestDetailRoute />
      </>,
      { as: "siteAdmin", path: "/guests/g-ana", route: "/guests/:guestId" },
    );

    cy.getBySel("guest-page").should("not.exist");
    cy.getByRole("heading", { name: "Ana" }).should("be.visible");
    cy.getBySel("pathname").should("have.text", "/guests/g-ana");
  });

  it("shows unavailable for a guest of another org", () => {
    cy.stubApiError("GET", "/organizations/{org_id}/guests/{guest_id}", {
      statusCode: 404,
    }).as("guest");
    cy.stubApi("GET", "/organizations/{org_id}/guests/banned", {
      body: { total: 0, guests: [] },
    });
    cy.mount(<GuestDetailRoute />, {
      as: "orgAdmin",
      path: "/guests/g-other",
      route: "/guests/:guestId",
    });

    cy.getBySel("guest-profile-unavailable").should("be.visible");
    cy.contains("h1, h2", "Guest not found").should("be.visible");
    cy.get("@guest.all").should("have.length", 1);
  });
});

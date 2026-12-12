import { makeGuest } from "../../../src/tests/factories";
import {
  lastToast,
  stubGuestProfile,
  stubGuestsPage,
} from "../../support/routes/guests";

const WEB = makeGuest({
  id: "guest-web",
  displayname: "Luna",
  mazmo_handle: null,
  mazmo_user_id: null,
  mazmo_profile: null,
  phone: "+5491155551234",
  instagram_username: null,
});
const MAZMO = makeGuest({
  id: "guest-mazmo",
  displayname: "Luna Dark",
  mazmo_handle: "lunadark",
  mazmo_user_id: 4242,
  phone: null,
  instagram_username: "luna.ig",
});
const OTHER = makeGuest({ id: "guest-sol", displayname: "Sol" });
const MERGED = {
  ...WEB,
  mazmo_handle: "lunadark",
  mazmo_user_id: 4242,
  instagram_username: "luna.ig",
};

function mergesTheWebGuestIntoItsMazmoTwin() {
  cy.loginAs("orgAdmin");
  stubGuestProfile(MAZMO);
  // Last, so `@getGuest` is this guest's request.
  stubGuestProfile(WEB);
  stubGuestsPage({ guests: [WEB, MAZMO, OTHER] });
  cy.visit("/guests/guest-web");
  cy.wait("@getGuest");

  cy.getBySel("guest-profile-merge").click();
  cy.location("pathname").should("eq", "/guests/guest-web/merge");
  cy.getBySel("merge-search").type("dark");
  cy.getBySel("merge-candidate-guest-sol").should("not.exist");
  cy.getBySel("merge-candidate-guest-mazmo").click();

  cy.getBySel("merge-result-name").should("have.text", "Luna");
  cy.getBySel("merge-result-mazmo").should("have.text", "@lunadark");
  cy.getBySel("merge-result-phone").should("have.text", "+5491155551234");
  cy.getBySel("merge-result-instagram").should("have.text", "@luna.ig");

  cy.stubApi("POST", "/organizations/{org_id}/guests/{keep_id}/merge", {
    body: MERGED,
    params: { keep_id: "guest-web" },
  }).as("merge");
  stubGuestProfile(MERGED);
  cy.getBySel("merge-confirm").click();

  cy.wait("@merge")
    .its("request.body")
    .should("deep.equal", { absorb_id: "guest-mazmo" });
  lastToast().should("have.text", "Guests merged");
  cy.location("pathname").should("eq", "/guests/guest-web");
  cy.getByRole("link", { name: "@lunadark on Mazmo" }).should("exist");
  cy.getBySel("guest-profile-phone").should("have.text", "+5491155551234");
}

describe("Merging two guests", () => {
  it(
    "merges a guest from the site into its Mazmo twin",
    mergesTheWebGuestIntoItsMazmoTwin,
  );

  it(
    "does it on a phone",
    { viewportWidth: 375, viewportHeight: 812 },
    mergesTheWebGuestIntoItsMazmoTwin,
  );

  it("shows the picker when the URL names the same guest twice", () => {
    cy.loginAs("orgAdmin");
    stubGuestProfile(WEB);
    stubGuestsPage({ guests: [WEB, MAZMO, OTHER] });
    cy.visit("/guests/guest-web/merge?with=guest-web");
    cy.getBySel("merge-picker").should("be.visible");
    cy.getBySel("merge-confirm").should("not.exist");
  });

  it("tells staff who open the URL that only admins merge", () => {
    cy.loginAs("staff");
    cy.visit("/guests/guest-web/merge?with=guest-mazmo");
    cy.getBySel("merge-admin-only").should(
      "have.text",
      "Only an admin of this organization can merge guests.",
    );
    cy.getBySel("merge-picker").should("not.exist");
    cy.getBySel("merge-confirm").should("not.exist");
  });
});

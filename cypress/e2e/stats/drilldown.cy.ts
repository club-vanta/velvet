import {
  requestQuery,
  stubDemographics,
  stubGuestPage,
  stubRetention,
  stubSegment,
  visitStats,
} from "../../support/routes/stats";

describe("Stats drill-down", () => {
  it("opens an age group under its chart with everything about it", () => {
    stubDemographics();
    stubSegment();
    visitStats("/stats?tab=demographics");
    cy.getBySel("stats-segment-option-AGE-AGE_50_PLUS").click();
    requestQuery("@getSegment").should("deep.equal", {
      kind: "AGE",
      value: "AGE_50_PLUS",
      from: "2026-01-15",
      to: "2026-04-16",
    });
    cy.getByRole("region", { name: "In detail: 50+" }).within(() => {
      cy.getBySel("stats-segment-people")
        .findBySel("stats-headline-value")
        .should("have.text", "8");
      stubGuestPage("guest-1", "Lucia");
      cy.getByRole("link", { name: "Lucia" }).click();
    });
    cy.location("pathname").should("eq", "/guests/guest-1");
  });

  it("opens the rest of a visit band from the period's faces on a phone", () => {
    cy.viewport(375, 812);
    stubRetention();
    stubSegment();
    visitStats("/stats?tab=retention");
    cy.getBySel("stats-period-crowd-more-first").click();
    requestQuery("@getSegment").should("include", {
      kind: "VISITS",
      value: "ONE",
    });
    cy.getBySel("stats-segment-panel").should("be.visible");
    cy.document().its("documentElement.scrollWidth").should("be.lte", 375);
    cy.getByRole("button", { name: "Close the detail" }).click();
    cy.getBySel("stats-segment-panel").should("not.exist");
  });
});

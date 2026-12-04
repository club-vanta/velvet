import { PeriodCrowd } from "./PeriodCrowd";
import { makeCrowd, makeFrequencyRows } from "@/tests/factories";

const mouse = { eventConstructor: "PointerEvent", pointerType: "mouse" };

function mountCrowd() {
  cy.mount(
    <PeriodCrowd
      crowd={makeCrowd()}
      frequency={makeFrequencyRows()}
      labelledBy="heading"
      onMore={cy.spy().as("onMore")}
    />,
    { lang: "es" },
  );
}

describe("<PeriodCrowd />", () => {
  it("puts each face in the row of how many times they came, with the band's full count", () => {
    mountCrowd();
    const rows = {
      first: { count: "70", faces: ["g-caro"] },
      second: { count: "30", faces: ["g-beto"] },
      few: { count: "15", faces: [] },
      regular: { count: "5", faces: ["g-ana"] },
    };
    for (const [band, { count, faces }] of Object.entries(rows)) {
      cy.getBySel(`stats-period-crowd-${band}`).within(() => {
        cy.getBySel("stats-crowd-count").should("have.text", count);
        cy.get("[data-guest]").should(($faces) => {
          expect($faces.toArray().map((f) => f.dataset.guest)).to.deep.equal(
            faces,
          );
        });
      });
    }
  });

  it("fades who has not come lately and keeps who still comes vivid", () => {
    mountCrowd();
    cy.getBySel("stats-face-g-beto").should("have.attr", "data-faded", "true");
    cy.getBySel("stats-face-g-ana").should("have.attr", "data-faded", "false");
  });

  it("shows who a face is, how often they came and when they last came", () => {
    mountCrowd();
    cy.getBySel("stats-face-g-beto").trigger("pointerover", mouse);
    cy.getBySel("stats-face-card-name").should("have.text", "Beto");
    cy.getBySel("stats-face-card-times").should("have.text", "Vino 2 veces");
    cy.getBySel("stats-face-card-recent").should(
      "have.text",
      "No viene hace un tiempo",
    );
    cy.getBySel("stats-face-g-caro").trigger("pointerover", mouse);
    cy.getBySel("stats-face-card-times").should("have.text", "Vino una vez");
  });

  it("offers the rest of a row, which opens that band's detail", () => {
    mountCrowd();
    cy.getBySel("stats-period-crowd-more-first")
      .should("have.text", "y 69 más")
      .click();
    cy.get("@onMore").should("have.been.calledOnceWith", "ONE");
  });

  it("offers no rest when every face of a band is shown", () => {
    cy.mount(
      <PeriodCrowd
        crowd={makeCrowd()}
        frequency={[
          { bucket: "ONE", guests: 1 },
          { bucket: "TWO", guests: 1 },
          { bucket: "THREE_FIVE", guests: 0 },
          { bucket: "SIX_PLUS", guests: 1 },
        ]}
        labelledBy="heading"
        onMore={cy.spy()}
      />,
      { lang: "es" },
    );
    cy.get("[data-cy^=stats-period-crowd-more]").should("not.exist");
  });
});

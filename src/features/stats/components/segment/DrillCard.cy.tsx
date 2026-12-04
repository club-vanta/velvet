import { useState } from "react";
import { DrillCard } from "./DrillCard";
import { StatsScopeContext } from "../../hooks/useStatsScope";
import type { StatsQuery } from "@/api/statsQuery";
import {
  ORG_ID,
  makeSegmentStats,
  makeSegmentSummary,
} from "@/tests/factories";
import {
  LAST_3_MONTHS,
  requestQuery,
  shouldHaveTable,
  stubSegment,
} from "../../../../../cypress/support/routes/stats";
import type { SegmentKind } from "../../lib/segment";

const AGE_OPTIONS = [
  { value: "AGE_18_24", label: "18-24" },
  { value: "AGE_50_PLUS", label: "50+" },
];

function mountCard({
  kind = "AGE",
  query = LAST_3_MONTHS,
}: { kind?: SegmentKind; query?: StatsQuery } = {}) {
  cy.mount(
    <StatsScopeContext
      value={{ orgId: ORG_ID, query, onShowEvent: cy.spy().as("onShowEvent") }}
    >
      <DrillCard title="Edad" kind={kind} options={AGE_OPTIONS}>
        {(_, { selected }) => <p data-cy="chart">{selected ?? "none"}</p>}
      </DrillCard>
    </StatsScopeContext>,
    { lang: "es" },
  );
}

function openGroup(value = "AGE_50_PLUS", kind: SegmentKind = "AGE") {
  cy.getBySel(`stats-segment-option-${kind}-${value}`).click();
}

describe("<DrillCard />", () => {
  it("opens a group under the card and asks for it with the filters", () => {
    stubSegment();
    mountCard();
    cy.getBySel("stats-segment-panel").should("not.exist");
    openGroup();
    requestQuery("@getSegment").should("deep.equal", {
      kind: "AGE",
      value: "AGE_50_PLUS",
      from: LAST_3_MONTHS.from,
      to: LAST_3_MONTHS.to,
    });
    cy.getByRole("heading", { name: "En detalle: 50+" }).should("be.visible");
    cy.getBySel("stats-segment-option-AGE-AGE_50_PLUS").should(
      "have.attr",
      "aria-pressed",
      "true",
    );
    cy.getBySel("chart").should("have.text", "AGE_50_PLUS");
  });

  it("closes the group on a second press and with the close button", () => {
    stubSegment();
    mountCard();
    openGroup();
    cy.getBySel("stats-segment-panel").should("be.visible");
    openGroup();
    cy.getBySel("stats-segment-panel").should("not.exist");
    openGroup();
    cy.getByRole("button", { name: "Cerrar el detalle" }).click();
    cy.getBySel("stats-segment-panel").should("not.exist");
    cy.getBySel("chart").should("have.text", "none");
  });

  it("keeps a group closed after new filters drop it and bring it back", () => {
    function Filters() {
      const [shown, setShown] = useState(true);
      return (
        <StatsScopeContext
          value={{ orgId: ORG_ID, query: LAST_3_MONTHS, onShowEvent: () => {} }}
        >
          <button data-cy="toggle-group" onClick={() => setShown(!shown)}>
            toggle
          </button>
          <DrillCard
            title="Edad"
            kind="AGE"
            options={shown ? AGE_OPTIONS : AGE_OPTIONS.slice(0, 1)}
          >
            {(_, { selected }) => <p data-cy="chart">{selected ?? "none"}</p>}
          </DrillCard>
        </StatsScopeContext>
      );
    }
    stubSegment();
    cy.mount(<Filters />, { lang: "es" });
    openGroup();
    cy.getBySel("stats-segment-panel").should("be.visible");
    cy.getBySel("toggle-group").click();
    cy.getBySel("stats-segment-panel").should("not.exist");
    cy.getBySel("toggle-group").click();
    cy.getBySel("stats-segment-option-AGE-AGE_50_PLUS").should("be.visible");
    cy.getBySel("stats-segment-panel").should("not.exist");
    cy.getBySel("chart").should("have.text", "none");
  });

  it("offers the bars in its hint only when they open a group", () => {
    mountCard();
    cy.getBySel("stats-segment-picker")
      .find("p")
      .should("have.text", "Tocá un grupo para ver todo sobre él.");
  });

  it("compares the group's numbers with everyone's", () => {
    stubSegment();
    mountCard();
    openGroup();
    const cards = {
      people: ["8", "20% de todos los que vinieron"],
      attended: ["22", "Todos: 88"],
      visits: ["2,8", "Todos: 2,2"],
      "no-show": ["13%", "Todos: 18%"],
      age: ["54,0", "Todos: 38,0"],
      arrival: ["35 min", "Todos: 52 min después del inicio"],
      lead: ["6 días antes", "Todos: 3 días antes"],
    };
    for (const [card, [value, under]] of Object.entries(cards)) {
      cy.getBySel(`stats-segment-${card}`).within(() => {
        cy.getBySel("stats-headline-value").should("have.text", value);
        cy.contains(under).should("exist");
      });
    }
  });

  it("splits the group by every trait but the one it was picked by", () => {
    stubSegment();
    mountCard();
    openGroup();
    cy.getBySel("stats-segment-split-AGE").should("not.exist");
    cy.getBySel("stats-segment-split-GENDER-MALE").should(
      "contain.text",
      "Este grupo 75% · todos 60%",
    );
    // Nobody here and 5% of everyone: still shown. Unknown is 5% too.
    cy.getBySel("stats-segment-split-GENDER-unknown").should("exist");
    cy.getBySel("stats-segment-split-VISITS").should("exist");
    cy.getBySel("stats-segment-split-LEAD_TIME").should("exist");
    cy.getBySel("stats-segment-split-ARRIVAL").should("exist");
  });

  it("shows the group event by event and who is in it", () => {
    stubSegment();
    mountCard();
    openGroup();
    shouldHaveTable("En cada evento", [
      ["Evento", "Fecha", "Vino", "De los que vinieron"],
      ["Alter Marzo", "10 de mar de 2026", "10", "25%"],
      ["Alter Abril", "4 de abr de 2026", "12", "25%"],
    ]);
    cy.getBySel("stats-segment-person-guest-1").within(() => {
      cy.getByRole("link", { name: "Lucia" }).should(
        "have.attr",
        "href",
        "/guests/guest-1",
      );
      cy.getBySel("stats-segment-person-times").should(
        "have.text",
        "Vino 6 · faltó 0",
      );
    });
    cy.getBySel("stats-segment-people-more").should("have.text", "y 6 más");
  });

  it("leaves out the trend for one event", () => {
    stubSegment(makeSegmentStats({ meetups: [], frequency: [] }));
    mountCard({ query: { meetupId: "m-march" } });
    openGroup();
    cy.getBySel("stats-segment-people-list").should("be.visible");
    cy.getBySel("stats-segment-trend").should("not.exist");
    cy.getBySel("stats-segment-split-VISITS").should("not.exist");
  });

  it("explains how a group picked by a sign-up or an arrival counts", () => {
    stubSegment(makeSegmentStats({ kind: "LEAD_TIME", value: "SAME_DAY" }));
    mountCard({ kind: "LEAD_TIME" });
    openGroup("AGE_50_PLUS", "LEAD_TIME");
    cy.getBySel("stats-segment-panel")
      .findBySel("stats-note")
      .should(
        "have.text",
        "Personas que lo hicieron al menos una vez. Sus números cuentan todas sus inscripciones con estos filtros.",
      );
  });

  it("shows a skeleton while loading and says when nobody is in the group", () => {
    stubSegment(
      makeSegmentStats({
        summary: makeSegmentSummary({ people: 0 }),
        guests: [],
        guests_total: 0,
      }),
      { delay: 500 },
    );
    mountCard();
    openGroup();
    cy.getBySel("stats-segment-skeleton").should("be.visible");
    cy.getBySel("stats-segment-empty").should(
      "have.text",
      "No hay nadie en este grupo con estos filtros.",
    );
  });

  it("offers a retry when the group fails to load", () => {
    stubSegment(makeSegmentStats(), { statusCode: 500 });
    mountCard();
    openGroup();
    cy.getBySel("stats-segment-panel").findBySel("stats-error").should("exist");
    stubSegment();
    cy.getBySel("stats-retry").click();
    cy.getBySel("stats-segment-people").should("be.visible");
  });

  it("opens an event from the group's bar at that event", () => {
    stubSegment();
    mountCard();
    openGroup();
    cy.getBySel("stats-segment-trend")
      .find(".recharts-bar-rectangle")
      .last()
      .click();
    cy.get("@onShowEvent").should("have.been.calledOnceWith", "m-april");
  });
});

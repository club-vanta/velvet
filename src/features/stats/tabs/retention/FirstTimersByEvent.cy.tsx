import { FirstTimersByEvent } from "./FirstTimersByEvent";
import { makeFirstTimer, makeNewReturningRow } from "@/tests/factories";

const mouse = { eventConstructor: "PointerEvent", pointerType: "mouse" };

function mountRows() {
  cy.mount(
    <FirstTimersByEvent
      meetups={[
        makeNewReturningRow(),
        makeNewReturningRow({
          meetup_id: "m-april",
          name: "Alter Abril",
          date: "2026-04-04T22:00:00Z",
          new: 0,
          first_timers: [],
        }),
      ]}
      labelledBy="heading"
    />,
    { lang: "es" },
  );
}

describe("<FirstTimersByEvent />", () => {
  it("lists the events newest first with how many first timers came back", () => {
    mountRows();
    cy.get("[data-cy^=stats-first-timers-m]").should(($rows) => {
      expect($rows.toArray().map((r) => r.dataset.cy)).to.deep.equal([
        "stats-first-timers-m-april",
        "stats-first-timers-meetup-1",
      ]);
    });
    cy.getBySel("stats-first-timers-m-april")
      .findBySel("stats-first-timers-back")
      .should("have.text", "Nadie nuevo");
    cy.getBySel("stats-first-timers-meetup-1")
      .findBySel("stats-first-timers-back")
      .should("have.text", "Volvieron 1 de 2");
  });

  it("keeps who came back vivid and fades who has not, with a card for each", () => {
    mountRows();
    cy.getBySel("stats-first-timer-face-g-dani").should(
      "have.attr",
      "data-faded",
      "false",
    );
    cy.getBySel("stats-first-timer-face-g-eli")
      .should("have.attr", "data-faded", "true")
      .trigger("pointerover", mouse);
    cy.getBySel("stats-face-card-name").should("have.text", "Eli");
    cy.getBySel("stats-face-card-back").should(
      "have.text",
      "Todavía no volvió",
    );
  });

  it("counts an event's first timers who came back, even with avatars", () => {
    cy.mount(
      <FirstTimersByEvent
        meetups={[
          makeNewReturningRow({
            first_timers: [
              makeFirstTimer({
                guest_id: "g-sol",
                displayname: "Sol",
                avatar_url: "https://cdn.mazmo.net/sol.jpg",
                came_back: true,
              }),
            ],
          }),
        ]}
        labelledBy="heading"
      />,
      { lang: "es" },
    );
    cy.getBySel("stats-first-timers-back").should(
      "have.text",
      "Volvieron 1 de 1",
    );
  });
});

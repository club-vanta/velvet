import { ChatButton } from "./ChatButton";

describe("<ChatButton />", () => {
  it("opens the WhatsApp chat in a new tab, with the text typed", () => {
    cy.mount(
      <ChatButton channel="whatsapp" to="+5491155551234" text="Hola Nube" />,
    );
    cy.getByRole("link", {
      name: "Write on WhatsApp (opens in a new tab)",
    })
      .should(
        "have.attr",
        "href",
        "https://wa.me/5491155551234?text=Hola%20Nube",
      )
      .and("have.attr", "target", "_blank")
      .and("have.attr", "rel", "noopener noreferrer");
  });

  it("opens the Telegram chat in a new tab, with the text typed", () => {
    cy.mount(<ChatButton channel="telegram" to="nube_tg" text="Hola Nube" />);
    cy.getByRole("link", {
      name: "Write on Telegram (opens in a new tab)",
    })
      .should("have.attr", "href", "https://t.me/nube_tg?text=Hola%20Nube")
      .and("have.attr", "target", "_blank")
      .and("have.attr", "rel", "noopener noreferrer");
  });

  it("names the channel when writing again", () => {
    cy.mount(
      <>
        <ChatButton channel="whatsapp" to="+5491155551234" text="Hola" again />
        <ChatButton channel="telegram" to="nube_tg" text="Hola" again />
      </>,
    );
    cy.getByRole("link", {
      name: "Write again on WhatsApp (opens in a new tab)",
    }).should("exist");
    cy.getByRole("link", {
      name: "Write again on Telegram (opens in a new tab)",
    }).should("exist");
  });
});

import { WhatsAppButton } from "./WhatsAppButton";

describe("<WhatsAppButton />", () => {
  it("opens the chat in a new tab, with the text typed", () => {
    cy.mount(<WhatsAppButton phone="+5491155551234" text="Hola Nube" />);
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

  it("says write again once someone wrote", () => {
    cy.mount(<WhatsAppButton phone="+5491155551234" text="Hola" again />);
    cy.getByRole("link", { name: "Write again (opens in a new tab)" }).should(
      "exist",
    );
  });
});

import { makeGuest, makeMazmoProfile } from "@/tests/factories";
import type { Role, Schema } from "@/tests/factories";
import { IdentityCard } from "./IdentityCard";

const LUNA = makeGuest({
  displayname: "Luna",
  mazmo_handle: "luna",
  mazmo_user_id: 1001,
  instagram_username: "luna.ig",
  telegram_username: "luna_tg",
  mazmo_profile: makeMazmoProfile({ pronoun: "FEMALE" }),
});

function mount(
  guest: Schema<"GuestPublic"> = LUNA,
  showBanned = false,
  as: Role = "orgAdmin",
) {
  cy.mount(
    <div className="@container">
      <IdentityCard
        guest={guest}
        Title="h1"
        detailsAs="h2"
        showBanned={showBanned}
      />
    </div>,
    { as },
  );
}

describe("<IdentityCard />", () => {
  it("titles the card with the name and labels the avatar", () => {
    mount();
    cy.getByRole("heading", { name: "Luna" }).should("match", "h1");
    cy.getByRole("heading", { name: "Details" }).should("match", "h2");
    cy.getByRole("img", { name: "Profile picture of Luna", native: false });
    cy.getBySel("guest-profile-pronoun").should("have.text", "she/her");
  });

  it("shows the Mazmo ID and Instagram link", () => {
    mount();
    cy.getBySel("guest-profile-mazmo-id").should("have.text", "1001");
    cy.getByRole("link", { name: "@luna.ig on Instagram" }).should(
      "have.attr",
      "href",
      "https://instagram.com/luna.ig",
    );
  });

  it("shows the Telegram link to an admin", () => {
    mount();
    cy.getByRole("link", { name: "@luna_tg on Telegram" }).should(
      "have.attr",
      "href",
      "https://t.me/luna_tg",
    );
  });

  it("shows the phone to an admin", () => {
    mount({ ...LUNA, phone: "+5491155551234" });
    cy.getBySel("guest-profile-phone").should("have.text", "+5491155551234");
  });

  it("shows Not set for missing IDs", () => {
    mount(
      makeGuest({
        mazmo_user_id: null,
        instagram_username: null,
        phone: null,
        telegram_username: null,
        mazmo_profile: null,
      }),
    );
    cy.getBySel("guest-profile-mazmo-id").should("have.text", "Not set");
    cy.getBySel("guest-profile-phone").should("have.text", "Not set");
    cy.getBySel("guest-profile-instagram").should("have.text", "Not set");
    cy.getBySel("guest-profile-telegram").should("have.text", "Not set");
  });

  it("tells staff that phone, Instagram and Telegram are for admins", () => {
    mount(makeGuest({ instagram_username: null, phone: null }), false, "staff");
    cy.getBySel("guest-profile-mazmo-id").should("have.text", "1001");
    cy.getBySel("restricted-value").should("have.length", 3);
    cy.getBySel("guest-profile-telegram").should(
      "have.text",
      "Hidden: Your role cannot see contact details",
    );
    cy.getBySel("guest-profile-phone").should(
      "have.text",
      "Hidden: Your role cannot see contact details",
    );
    cy.getBySel("guest-profile-instagram").should(
      "have.text",
      "Hidden: Your role cannot see contact details",
    );
  });

  it("shows the org vant and Mazmo's flags as badges", () => {
    mount(
      { ...LUNA, mazmo_profile: makeMazmoProfile({ mazmo_suspended: true }) },
      true,
    );
    cy.getBySel("guest-badge-vanted").should("have.text", "Vanted");
    cy.getBySel("guest-badge-mazmo-suspended").should(
      "have.text",
      "Suspended on Mazmo",
    );
  });

  it("has no accessibility violations", () => {
    mount(LUNA, true);
    cy.checkA11yAA();
  });
});

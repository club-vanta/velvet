import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { makeGuest } from "@/tests/factories";
import { EditGuestDialog } from "./EditGuestDialog";

const LUNA = makeGuest({
  id: "g-1",
  displayname: "Luna",
  instagram_username: "luna.ig",
  telegram_username: "luna_tg",
});

const PATCH_GUEST = "/organizations/{org_id}/guests/{guest_id}";

function mount(canEditContact: boolean) {
  toast.dismiss();
  cy.mount(
    <>
      <Toaster />
      <EditGuestDialog
        guest={LUNA}
        canEditContact={canEditContact}
        canMerge={canEditContact}
        onClose={cy.spy().as("onClose")}
      />
    </>,
    { as: canEditContact ? "orgAdmin" : "staff" },
  );
}

describe("<EditGuestDialog />", () => {
  beforeEach(() => mount(true));

  it("starts from the current values", () => {
    cy.getByRole("textbox", { name: "Display Name" }).should(
      "have.value",
      "Luna",
    );
    cy.getByRole("textbox", { name: "Instagram (optional)" }).should(
      "have.value",
      "luna.ig",
    );
    cy.getByRole("textbox", { name: "Telegram (optional)" }).should(
      "have.value",
      "luna_tg",
    );
  });

  it("saves a new Telegram handle", () => {
    cy.stubApi("PATCH", PATCH_GUEST, {
      body: LUNA,
      params: { guest_id: "g-1" },
    }).as("edit");
    cy.getBySel("edit-guest-telegram").clear();
    cy.getBySel("edit-guest-telegram").type("@Luna_Nueva");
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit")
      .its("request.body")
      .should("deep.equal", { telegram_username: "@Luna_Nueva" });
  });

  it("explains an invalid Telegram handle", () => {
    cy.stubApiError("PATCH", PATCH_GUEST, {
      statusCode: 422,
      detail: "invalid_telegram",
    }).as("edit");
    cy.getBySel("edit-guest-telegram").clear();
    cy.getBySel("edit-guest-telegram").type("luna");
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit");
    cy.get('[data-sonner-toast][data-type="error"] [data-title]').should(
      "have.text",
      "Check the Telegram username: 5 to 32 letters, numbers or _.",
    );
  });

  it("saves only what changed, then closes", () => {
    cy.stubApi("PATCH", "/organizations/{org_id}/guests/{guest_id}", {
      body: LUNA,
      params: { guest_id: "g-1" },
    }).as("edit");
    cy.getBySel("edit-guest-instagram").clear();
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit")
      .its("request.body")
      .should("deep.equal", { instagram_username: null });
    cy.get("@onClose").should("have.been.calledOnce");
  });

  it("can't save a blank name", () => {
    cy.getBySel("edit-guest-displayname").clear();
    cy.getBySel("edit-guest-dialog-confirm").should("be.disabled");
  });

  it("stays open when saving fails", () => {
    cy.stubApiError("PATCH", "/organizations/{org_id}/guests/{guest_id}", {
      statusCode: 500,
    }).as("edit");
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit");
    cy.get("@onClose").should("not.have.been.called");
    cy.getBySel("edit-guest-displayname").should("be.enabled");
  });

  it("saves a new phone", () => {
    cy.stubApi("PATCH", PATCH_GUEST, {
      body: LUNA,
      params: { guest_id: "g-1" },
    }).as("edit");
    cy.getBySel("edit-guest-phone").type("011 15 5555-1234");
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit")
      .its("request.body")
      .should("deep.equal", { phone: "011 15 5555-1234" });
  });

  it("offers the merge when the phone is taken", () => {
    cy.stubApiError("PATCH", PATCH_GUEST, {
      statusCode: 409,
      detail: { code: "phone_taken", guest_id: "g-2" },
    }).as("edit");
    cy.getBySel("edit-guest-phone").type("1155551234");
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit");
    cy.getBySel("guest-conflict-notice").should(
      "have.text",
      "This number already belongs to another guest of this organization. Compare and merge",
    );
    cy.getBySel("guest-conflict-merge").should(
      "have.attr",
      "href",
      "/guests/g-1/merge?with=g-2",
    );
    cy.getBySel("edit-guest-phone").should("have.value", "1155551234");
    cy.get("@onClose").should("not.have.been.called");
    cy.get("[data-sonner-toast]").should("not.exist");
  });

  it("explains an invalid phone", () => {
    cy.stubApiError("PATCH", PATCH_GUEST, {
      statusCode: 422,
      detail: "invalid_phone",
    }).as("edit");
    cy.getBySel("edit-guest-phone").type("123");
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit");
    cy.get('[data-sonner-toast][data-type="error"] [data-title]').should(
      "have.text",
      "Check the number: include the area code.",
    );
  });

  it("has no accessibility violations", () => {
    cy.getByRole("dialog", { native: false }).should(
      "have.css",
      "opacity",
      "1",
    );
    cy.checkA11yAA('[role="dialog"]');
  });
});

describe("<EditGuestDialog /> for staff", () => {
  beforeEach(() => mount(false));

  it("hides phone, Instagram and Telegram from staff", () => {
    cy.stubApi("PATCH", PATCH_GUEST, {
      body: LUNA,
      params: { guest_id: "g-1" },
    }).as("edit");
    cy.getBySel("edit-guest-phone").should("not.exist");
    cy.getBySel("edit-guest-instagram").should("not.exist");
    cy.getBySel("edit-guest-telegram").should("not.exist");
    cy.getBySel("edit-guest-displayname").clear();
    cy.getBySel("edit-guest-displayname").type("Luna Roja");
    cy.getBySel("edit-guest-dialog-confirm").click();

    cy.wait("@edit")
      .its("request.body")
      .should("deep.equal", { displayname: "Luna Roja" });
  });
});

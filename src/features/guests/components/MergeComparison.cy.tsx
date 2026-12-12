import { makeGuest } from "@/tests/factories";
import { mergePreview } from "../lib/mergePreview";
import { MergeComparison } from "./MergeComparison";

const WEB = makeGuest({
  id: "g-1",
  displayname: "Luna",
  mazmo_handle: null,
  mazmo_user_id: null,
  phone: "+5491155551234",
  instagram_username: null,
});
const MAZMO = makeGuest({
  id: "g-2",
  displayname: "Luna Mazmo",
  mazmo_handle: "luna",
  mazmo_user_id: 1001,
  phone: null,
  instagram_username: "luna.ig",
});

function mount(keep = WEB, absorb = MAZMO) {
  cy.mount(
    <div className="@container">
      <MergeComparison
        keep={keep}
        absorb={absorb}
        preview={mergePreview(keep, absorb)}
        isPending={false}
        onSwap={cy.spy().as("onSwap")}
        onConfirm={cy.spy().as("onConfirm")}
      />
    </div>,
    { as: "orgAdmin" },
  );
}

describe("<MergeComparison />", () => {
  it("shows both guests and the result side by side", () => {
    mount();
    cy.getBySel("merge-keep-name").should("have.text", "Luna");
    cy.getBySel("merge-keep-mazmo").should("have.text", "Not set");
    cy.getBySel("merge-absorb-name").should("have.text", "Luna Mazmo");
    cy.getBySel("merge-absorb-phone").should("have.text", "Not set");
    cy.getBySel("merge-result-name").should("have.text", "Luna");
    cy.getBySel("merge-result-mazmo").should("have.text", "@luna");
    cy.getBySel("merge-result-phone").should("have.text", "+5491155551234");
    cy.getBySel("merge-result-instagram").should("have.text", "@luna.ig");
    cy.getBySel("merge-warning").should(
      "have.text",
      "RSVPs, vants and history move to the guest that stays. This cannot be undone from Velvet.",
    );
    cy.getBySel("merge-confirm").click();
    cy.get("@onConfirm").should("have.been.calledOnce");
  });

  it("puts the guests side by side on a wide screen", () => {
    cy.viewport(1024, 800);
    mount();
    cy.getBySel("merge-keep").then(($keep) => {
      cy.getBySel("merge-absorb").should(($absorb) => {
        expect($absorb.offset()?.top).to.equal($keep.offset()?.top);
      });
    });
  });

  it("stacks the guests on a phone", () => {
    cy.viewport(375, 812);
    mount();
    cy.getBySel("merge-keep").then(($keep) => {
      cy.getBySel("merge-absorb").should(($absorb) => {
        expect($absorb.offset()?.top).to.be.greaterThan(
          $keep.offset()?.top ?? 0,
        );
      });
    });
  });

  it("does not let a conflict be merged", () => {
    mount(MAZMO, {
      ...MAZMO,
      id: "g-3",
      mazmo_handle: "sol",
      mazmo_user_id: 2,
    });
    cy.getBySel("merge-conflict").should(
      "have.text",
      "Both guests have different Mazmo accounts. Unlink one first.",
    );
    cy.getBySel("merge-confirm").should("be.disabled");
    cy.getBySel("merge-conflict")
      .invoke("attr", "id")
      .then((id) => {
        cy.getBySel("merge-confirm").should(
          "have.attr",
          "aria-describedby",
          id,
        );
      });
  });

  it("passes the swap up", () => {
    mount();
    cy.getBySel("merge-swap").click();
    cy.get("@onSwap").should("have.been.calledOnce");
  });

  it("has no accessibility violations", () => {
    mount();
    cy.checkA11yAA();
  });
});

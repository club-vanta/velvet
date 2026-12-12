import { Table, TableBody } from "@/components/ui/table";
import { formatDate, formatDateTime } from "@/lib/format";
import { makeApiToken } from "@/tests/factories";
import { ApiTokenRow } from "./ApiTokenRow";

type Props = Parameters<typeof ApiTokenRow>[0];

function mountRow(props: Partial<Props> = {}) {
  cy.mount(
    <Table>
      <TableBody>
        <ApiTokenRow
          token={makeApiToken()}
          toggling={false}
          onRoll={cy.spy().as("onRoll")}
          onToggle={cy.spy().as("onToggle")}
          onDelete={cy.spy().as("onDelete")}
          {...props}
        />
      </TableBody>
    </Table>,
  );
}

describe("<ApiTokenRow />", () => {
  it("shows a new token's name, permissions, state and dates", () => {
    mountRow();
    cy.getBySel("api-token-name").should("have.text", "Sitio club-vanta.com");
    cy.getBySel("api-token-permissions").should(
      "have.text",
      "Create sign-up requests",
    );
    cy.getBySel("api-token-state").should("have.text", "Active");
    cy.getBySel("api-token-expires").should("have.text", "Never");
    cy.getBySel("api-token-last-used").should("have.text", "Never used");
  });

  it("shows when it expires and when it was last used", () => {
    const token = makeApiToken({
      expires_at: "2099-03-01T23:59:59Z",
      last_used_at: "2026-12-10T21:30:00Z",
    });
    mountRow({ token });
    cy.getBySel("api-token-expires").should(
      "have.text",
      formatDate("2099-03-01T23:59:59Z"),
    );
    cy.getBySel("api-token-last-used").should(
      "have.text",
      formatDateTime("2026-12-10T21:30:00Z"),
    );
  });

  it("says an expired token expired", () => {
    mountRow({ token: makeApiToken({ expires_at: "2026-01-01T00:00:00Z" }) });
    cy.getBySel("api-token-state").should("have.text", "Expired");
  });

  it("offers to disable an active token", () => {
    mountRow();
    cy.getBySel("api-token-toggle").should("have.text", "Disable").click();
    cy.get("@onToggle").should("have.been.calledOnce");
  });

  it("offers to enable a disabled token", () => {
    mountRow({ token: makeApiToken({ status: "disabled" }) });
    cy.getBySel("api-token-state").should("have.text", "Disabled");
    cy.getBySel("api-token-toggle").should("have.text", "Enable");
  });

  it("blocks a second toggle while one is in flight", () => {
    mountRow({ toggling: true });
    cy.getBySel("api-token-toggle").should("be.disabled");
  });

  it("asks to roll and to delete", () => {
    mountRow();
    cy.getBySel("api-token-roll").click();
    cy.get("@onRoll").should("have.been.calledOnce");
    cy.getBySel("api-token-delete").click();
    cy.get("@onDelete").should("have.been.calledOnce");
  });
});

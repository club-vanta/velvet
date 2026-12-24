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
          onEdit={cy.spy().as("onEdit")}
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
    cy.getBySel("token-permission-chip").should(
      "have.text",
      "Create sign-up requests",
    );
    cy.getBySel("api-token-ip").should("not.exist");
    cy.getBySel("api-token-not-before").should("not.exist");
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

  it("shows the first three permissions as chips and counts the rest", () => {
    const token = makeApiToken({
      permissions: ["meetups:read", "rsvps:edit", "guests:read", "bans:read"],
    });
    mountRow({ token });
    cy.getBySel("token-permission-chip").then((chips) => {
      expect([...chips].map((c) => c.textContent)).to.deep.equal([
        "Meetups: read",
        "Guest list: edit",
        "Guests: read",
      ]);
    });
    cy.getBySel("token-permission-more")
      .find("[aria-hidden]")
      .should("have.text", "+1");
    cy.getBySel("token-permission-more")
      .find(".sr-only")
      .should("have.text", "Vants: read");
  });

  it("counts the IP ranges of both lists", () => {
    mountRow({
      token: makeApiToken({
        ip_filter: { in: ["10.0.0.0/8"], not_in: ["10.1.0.0/16"] },
      }),
    });
    cy.getBySel("api-token-ip").should("have.text", "IP: 2 ranges");
  });

  it("shows a token that is not valid yet with its start", () => {
    const notBefore = "2099-01-01T03:00:00Z";
    mountRow({ token: makeApiToken({ not_before: notBefore }) });
    cy.getBySel("api-token-state").should("have.text", "Not valid yet");
    cy.getBySel("api-token-not-before").should(
      "have.text",
      `Valid from ${formatDateTime(notBefore)}`,
    );
  });

  it("asks to edit", () => {
    mountRow();
    cy.getBySel("api-token-edit").click();
    cy.get("@onEdit").should("have.been.calledOnce");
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

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { components } from "@/api/types";
import { useLanguage } from "@/lib/i18n";
import { useUpdateApiToken } from "../api/useApiTokens";
import { DeleteApiTokenDialog } from "./DeleteApiTokenDialog";
import { RollApiTokenDialog } from "./RollApiTokenDialog";
import { TokenStateBadge } from "./TokenStateBadge";

type ApiToken = components["schemas"]["ApiToken"];

/**
 * Roll, disable or enable, and delete one token, with its status.
 * None of them touch the form: the token keeps its id and its settings,
 * so the unsaved changes of the screen stay.
 */
export function TokenActions({
  orgId,
  token,
  onDeleted,
}: {
  orgId: string;
  token: ApiToken;
  /** Called once the delete succeeded, to leave the screen of a gone token. */
  onDeleted: () => void;
}) {
  const { t } = useLanguage();
  const update = useUpdateApiToken(orgId);
  const [dialog, setDialog] = useState<"roll" | "delete" | null>(null);
  const disabled = token.status === "disabled";
  const close = () => setDialog(null);

  return (
    <section className="space-y-3 border-t pt-6" data-cy="api-token-actions">
      <TokenStateBadge token={token} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          onClick={() => setDialog("roll")}
          data-cy="api-token-roll"
        >
          {t("rollApiToken")}
        </Button>
        <Button
          variant="outline"
          disabled={update.isPending}
          onClick={() =>
            update.mutate({
              tokenId: token.id,
              body: { status: disabled ? "active" : "disabled" },
            })
          }
          data-cy="api-token-toggle"
        >
          {t(disabled ? "enableApiToken" : "disableApiToken")}
        </Button>
        <Button
          variant="destructive"
          onClick={() => setDialog("delete")}
          data-cy="api-token-delete"
        >
          {t("deleteApiToken")}
        </Button>
      </div>

      {dialog === "roll" && (
        <RollApiTokenDialog orgId={orgId} token={token} onClose={close} />
      )}
      {dialog === "delete" && (
        <DeleteApiTokenDialog
          orgId={orgId}
          token={token}
          onClose={close}
          onDeleted={onDeleted}
        />
      )}
    </section>
  );
}

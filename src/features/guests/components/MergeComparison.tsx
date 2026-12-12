import { useId } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { components } from "@/api/types";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import type { MergeConflict, MergePreview } from "../lib/mergePreview";

type Guest = components["schemas"]["GuestPublic"];
type Fields = MergePreview["result"];

const CONFLICT_MESSAGE: Record<MergeConflict, TranslationKey> = {
  mazmo: "mergeConflictMazmo",
  phone: "mergeConflictPhone",
};

/**
 * The two guests side by side (stacked on a phone) and what the one that
 * stays will look like. A conflict the backend would refuse is spelled out
 * and keeps Merge disabled.
 */
export function MergeComparison({
  keep,
  absorb,
  preview,
  isPending,
  onSwap,
  onConfirm,
}: {
  keep: Guest;
  absorb: Guest;
  preview: MergePreview;
  isPending: boolean;
  onSwap: () => void;
  onConfirm: () => void;
}) {
  const { t } = useLanguage();
  const conflictId = useId();
  const blocked = preview.conflicts.length > 0;
  return (
    <div className="space-y-4" data-cy="merge-comparison">
      <div className="grid gap-3 @lg:grid-cols-2">
        <GuestColumn
          data-cy="merge-keep"
          title={t("mergeKeeps")}
          fields={keep}
        />
        <GuestColumn
          data-cy="merge-absorb"
          title={t("mergeAbsorbed")}
          fields={absorb}
        />
      </div>
      <GuestColumn
        data-cy="merge-result"
        title={t("mergeResult")}
        fields={preview.result}
      />
      {blocked ? (
        <Alert variant="destructive" id={conflictId} data-cy="merge-conflict">
          <AlertDescription>
            {preview.conflicts.map((c) => t(CONFLICT_MESSAGE[c])).join(" ")}
          </AlertDescription>
        </Alert>
      ) : (
        <p className="text-sm text-muted-foreground" data-cy="merge-warning">
          {t("mergeWarning")}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          data-cy="merge-swap"
          onClick={onSwap}
          disabled={isPending}
        >
          <ArrowLeftRight aria-hidden="true" />
          {t("mergeSwap")}
        </Button>
        <Button
          data-cy="merge-confirm"
          onClick={onConfirm}
          disabled={blocked || isPending}
          aria-describedby={blocked ? conflictId : undefined}
        >
          {isPending ? t("merging") : t("mergeConfirm")}
        </Button>
      </div>
    </div>
  );
}

function GuestColumn({
  title,
  fields,
  "data-cy": dataCy,
}: {
  title: string;
  fields: Fields;
  "data-cy": string;
}) {
  const { t } = useLanguage();
  const notSet = <span className="text-muted-foreground">{t("notSet")}</span>;
  const rows: [TranslationKey, string, string | null][] = [
    ["displayName", "name", fields.displayname],
    [
      "mazmoUsername",
      "mazmo",
      fields.mazmo_handle ? `@${fields.mazmo_handle}` : null,
    ],
    ["phone", "phone", fields.phone],
    [
      "instagramCol",
      "instagram",
      fields.instagram_username ? `@${fields.instagram_username}` : null,
    ],
    [
      "telegramCol",
      "telegram",
      fields.telegram_username ? `@${fields.telegram_username}` : null,
    ],
  ];
  return (
    <section className="rounded-lg border p-4" data-cy={dataCy}>
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {rows.map(([label, key, value]) => (
          <div key={key} className="contents">
            <dt className="text-muted-foreground">{t(label)}</dt>
            <dd className="min-w-0 break-words" data-cy={`${dataCy}-${key}`}>
              {value ?? notSet}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

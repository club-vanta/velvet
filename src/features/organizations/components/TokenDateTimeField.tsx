import { useId } from "react";
import { Input } from "@/components/ui/input";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import { localTimeZone, type LocalDateTime } from "../lib/tokenWindow";

/**
 * An edge of the validity window: a local date and an optional local time,
 * with the browser's time zone written next to them. No `min`: an untouched
 * past value (an expired token being renamed) must not block the form.
 */
export function TokenDateTimeField({
  label,
  noTimeHint,
  value,
  error,
  onChange,
  "data-cy": dataCy,
}: {
  label: string;
  noTimeHint: string;
  value: LocalDateTime;
  error: string | null;
  onChange: (next: LocalDateTime) => void;
  "data-cy": string;
}) {
  const { t } = useLanguage();
  const dateId = useId();
  const timeId = useId();
  const hintId = useId();
  const errorId = useId();
  const describedBy = error ? `${hintId} ${errorId}` : hintId;

  return (
    <fieldset className="space-y-1.5" data-cy={dataCy}>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        <div className="space-y-1">
          <label htmlFor={dateId} className="text-xs text-muted-foreground">
            {t("tokenDate")}
          </label>
          <Input
            id={dateId}
            type="date"
            value={value.date}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) =>
              onChange({
                date: e.target.value,
                time: e.target.value ? value.time : "",
              })
            }
            data-cy="window-date"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={timeId} className="text-xs text-muted-foreground">
            {t("tokenTime")}
          </label>
          <Input
            id={timeId}
            type="time"
            value={value.time}
            disabled={!value.date}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ ...value, time: e.target.value })}
            data-cy="window-time"
          />
        </div>
      </div>
      <p id={hintId} className="text-xs text-muted-foreground">
        {noTimeHint} {fillPlaceholders(t("tokenTimeZone"), [localTimeZone()])}
      </p>
      <p
        id={errorId}
        className="text-xs text-destructive"
        data-cy="window-error"
      >
        {error}
      </p>
    </fieldset>
  );
}

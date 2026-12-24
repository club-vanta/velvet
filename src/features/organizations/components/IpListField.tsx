import { useId, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fillPlaceholders, useLanguage } from "@/lib/i18n";
import { parseCidr } from "../lib/ipFilter";

/**
 * One list of an IP filter: an input that checks each entry as the backend
 * would, and the entries with a remove button. Entries already saved stay as
 * the API sent them.
 */
export function IpListField({
  label,
  hint,
  values,
  max,
  onChange,
  "data-cy": dataCy,
}: {
  label: string;
  hint: string;
  values: readonly string[];
  max: number;
  onChange: (next: string[]) => void;
  "data-cy": string;
}) {
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const full = values.length >= max;

  function add() {
    const result = parseCidr(text);
    if (!result.ok) {
      setError(
        result.reason === "invalid"
          ? t("tokenIpInvalid")
          : fillPlaceholders(
              t(
                result.reason === "hostBits"
                  ? "tokenIpHostBits"
                  : "tokenIpMapped",
              ),
              [result.suggestion],
            ),
      );
      return;
    }
    if (values.includes(result.value)) {
      setError(fillPlaceholders(t("tokenIpDuplicate"), [result.value]));
      return;
    }
    onChange([...values, result.value]);
    setText("");
    setError(null);
  }

  return (
    <div className="space-y-1.5" data-cy={dataCy}>
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <p id={hintId} className="text-xs text-muted-foreground">
        {full ? fillPlaceholders(t("tokenIpFull"), [String(max)]) : hint}
      </p>
      <div className="flex gap-2">
        <Input
          id={inputId}
          value={text}
          placeholder={t("tokenIpPlaceholder")}
          disabled={full}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            // Enter adds the entry instead of submitting the dialog's form.
            if (e.key === "Enter") {
              e.preventDefault();
              if (text.trim()) add();
            }
          }}
          data-cy="ip-input"
        />
        <Button
          type="button"
          variant="outline"
          disabled={full || !text.trim()}
          onClick={add}
          data-cy="ip-add"
        >
          {t("tokenIpAdd")}
        </Button>
      </div>
      <p
        id={errorId}
        role="alert"
        className="text-xs text-destructive"
        data-cy="ip-error"
      >
        {error}
      </p>
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" data-cy="ip-entries">
          {values.map((value) => (
            <li
              key={value}
              className="flex items-center gap-1 rounded-md border py-0.5 pr-0.5 pl-2 font-mono text-xs"
              data-cy="ip-entry"
            >
              {value}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={fillPlaceholders(t("tokenIpRemove"), [value])}
                onClick={() => onChange(values.filter((v) => v !== value))}
                data-cy="ip-remove"
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

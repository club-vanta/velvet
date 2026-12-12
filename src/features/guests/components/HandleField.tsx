import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n";
import { DialogField } from "./DialogField";

const NETWORKS = {
  instagram: { label: "instagramLabel", placeholder: "instagramPlaceholder" },
  telegram: { label: "telegramLabel", placeholder: "telegramPlaceholder" },
} as const;

/** An optional Instagram or Telegram handle field of the guest dialogs. */
export function HandleField({
  network,
  id,
  value,
  onChange,
  disabled,
}: {
  network: keyof typeof NETWORKS;
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const { t } = useLanguage();
  const { label, placeholder } = NETWORKS[network];
  return (
    <DialogField htmlFor={id} label={t(label)}>
      <Input
        id={id}
        data-cy={id}
        placeholder={t(placeholder)}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </DialogField>
  );
}

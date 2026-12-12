import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { whatsAppUrl } from "../lib/whatsapp";

/** Opens a WhatsApp chat with `phone`, with `text` typed and ready to send. */
export function WhatsAppButton({
  phone,
  text,
  again = false,
}: {
  phone: string;
  text: string;
  /** Someone already wrote to them: the button says "Write again". */
  again?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <a
      href={whatsAppUrl(phone, text)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ variant: "outline", size: "sm" })}
      data-cy="whatsapp-button"
    >
      {again ? t("writeAgain") : t("writeOnWhatsApp")}
      <span className="sr-only"> {t("opensInNewTab")}</span>
    </a>
  );
}

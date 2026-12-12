import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { telegramUrl } from "../lib/telegram";
import { whatsAppUrl } from "../lib/whatsapp";

const CHANNELS = {
  whatsapp: {
    url: whatsAppUrl,
    label: "writeOnWhatsApp",
    againLabel: "writeAgainOnWhatsApp",
  },
  telegram: {
    url: telegramUrl,
    label: "writeOnTelegram",
    againLabel: "writeAgainOnTelegram",
  },
} as const;

export type ChatChannel = keyof typeof CHANNELS;

/**
 * Opens a chat with someone in a new tab, with `text` typed and ready to
 * send: on WhatsApp `to` is the phone (E.164), on Telegram the username.
 */
export function ChatButton({
  channel,
  to,
  text,
  again = false,
}: {
  channel: ChatChannel;
  to: string;
  text: string;
  /** Someone already wrote to them: the button says "Write again". */
  again?: boolean;
}) {
  const { t } = useLanguage();
  const { url, label, againLabel } = CHANNELS[channel];
  return (
    <a
      href={url(to, text)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ variant: "outline", size: "sm" })}
      data-cy={`${channel}-button`}
    >
      {t(again ? againLabel : label)}
      <span className="sr-only"> {t("opensInNewTab")}</span>
    </a>
  );
}

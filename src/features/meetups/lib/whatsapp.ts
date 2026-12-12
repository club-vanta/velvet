import { formatDate } from "@/lib/format";

/** The message for a guest whose request was approved. */
export const WHATSAPP_APPROVAL_TEMPLATE =
  "¡Hola {alias}! Te escribimos de Club Vanta: tu pedido para {meetup} del {fecha} quedó aprobado y ya estás en la lista. Antes de venir, leé las reglas: https://club-vanta.com/reglas ¡Te esperamos!";

/** The approval message for `alias`, with the meetup's name and date. */
export function approvalMessage({
  alias,
  meetupName,
  date,
}: {
  alias: string;
  meetupName: string;
  date: string;
}): string {
  // Replacer functions: the alias comes from the public form, and a "$&" in
  // a replacement string would be read as a pattern.
  return WHATSAPP_APPROVAL_TEMPLATE.replace("{alias}", () => alias)
    .replace("{meetup}", () => meetupName)
    .replace("{fecha}", () => formatDate(date));
}

/** A link that opens a WhatsApp chat with `phone` (E.164) and `text` typed. */
export function whatsAppUrl(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/^\+/, "")}?text=${encodeURIComponent(text)}`;
}

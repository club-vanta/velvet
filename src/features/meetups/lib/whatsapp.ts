import { formatDate } from "@/lib/format";

/**
 * The message for a guest whose request was approved.
 * PENDING: placeholder text, replace before merging (open question 2 of the
 * spec).
 */
export const WHATSAPP_APPROVAL_TEMPLATE =
  "[PENDIENTE: texto de aprobación, pregunta abierta 2 del spec] Hola {alias}, te esperamos en {meetup} el {fecha}.";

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

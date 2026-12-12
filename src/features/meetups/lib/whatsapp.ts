/** A link that opens a WhatsApp chat with `phone` (E.164) and `text` typed. */
export function whatsAppUrl(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/^\+/, "")}?text=${encodeURIComponent(text)}`;
}

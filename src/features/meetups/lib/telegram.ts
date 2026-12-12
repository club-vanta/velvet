/**
 * A link that opens a Telegram chat with `username` and `text` typed in the
 * input bar: the `text` parameter of public username links
 * (https://core.telegram.org/api/links#public-username-links).
 */
export function telegramUrl(username: string, text: string): string {
  return `https://t.me/${encodeURIComponent(username)}?text=${encodeURIComponent(text)}`;
}

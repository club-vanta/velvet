import { fillPlaceholders, type TranslationKey } from "@/lib/i18n";

type Translate = (key: TranslationKey) => string;

/**
 * Who did something: the user's name, or the API token's name with a marker
 * when a token acted (spec 14.4). Null when nobody is recorded.
 */
export function actorName(
  userName: string | null | undefined,
  tokenName: string | null | undefined,
  t: Translate,
): string | null {
  if (userName) return userName;
  if (tokenName) return fillPlaceholders(t("actorApiToken"), [tokenName]);
  return null;
}

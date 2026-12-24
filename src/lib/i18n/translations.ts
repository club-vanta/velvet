import * as apiTokens from "./messages/apiTokens";
import * as auth from "./messages/auth";
import * as common from "./messages/common";
import * as dashboard from "./messages/dashboard";
import * as events from "./messages/events";
import * as guestTypes from "./messages/guestTypes";
import * as guests from "./messages/guests";
import * as mazmo from "./messages/mazmo";
import * as meetups from "./messages/meetups";
import * as navigation from "./messages/navigation";
import * as notifications from "./messages/notifications";
import * as organizations from "./messages/organizations";
import * as registrations from "./messages/registrations";
import * as roles from "./messages/roles";
import * as staff from "./messages/staff";
import * as stats from "./messages/stats";
import * as statsSegment from "./messages/statsSegment";

export type Lang = "en" | "es";

/**
 * One module per area of the app. Keys stay flat and global, so a key must be
 * unique across modules (i18n.test.ts checks it). Add new strings to the
 * module of the area that shows them.
 */
export const messageModules = {
  navigation,
  common,
  auth,
  dashboard,
  meetups,
  registrations,
  guests,
  guestTypes,
  mazmo,
  staff,
  organizations,
  apiTokens,
  roles,
  stats,
  statsSegment,
  events,
  notifications,
};

export const translations = {
  en: {
    ...navigation.en,
    ...common.en,
    ...auth.en,
    ...dashboard.en,
    ...meetups.en,
    ...registrations.en,
    ...guests.en,
    ...guestTypes.en,
    ...mazmo.en,
    ...staff.en,
    ...organizations.en,
    ...apiTokens.en,
    ...roles.en,
    ...stats.en,
    ...statsSegment.en,
    ...events.en,
    ...notifications.en,
  },
  es: {
    ...navigation.es,
    ...common.es,
    ...auth.es,
    ...dashboard.es,
    ...meetups.es,
    ...registrations.es,
    ...guests.es,
    ...guestTypes.es,
    ...mazmo.es,
    ...staff.es,
    ...organizations.es,
    ...apiTokens.es,
    ...roles.es,
    ...stats.es,
    ...statsSegment.es,
    ...events.es,
    ...notifications.es,
  },
} satisfies Record<Lang, Record<string, string>>;

export type TranslationKey = keyof typeof translations.en;

/** The string for `key` in `lang`. Pure, so code outside React can use it. */
export function translate(lang: Lang, key: TranslationKey): string {
  return translations[lang][key];
}

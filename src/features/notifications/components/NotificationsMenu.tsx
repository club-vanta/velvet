import { Bell, BellOff } from "lucide-react";
import { MENU_TRIGGER_CLASS } from "@/components/menuTrigger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/lib/i18n";
import { usePushDevice, type DeviceState } from "../hooks/usePushDevice";

const EXPLANATIONS = {
  unsupported: "pushUnsupported",
  "needs-install": "pushIosInstall",
  denied: "pushDenied",
  off: "pushMenuOff",
  on: "pushMenuOn",
} as const satisfies Record<DeviceState, string>;

/**
 * The bell in the top bar: shows whether this device gets sign-up alerts and
 * turns them on or off. It is always there for eligible admins, so "Not now"
 * on the banner is never a dead end. It renders nothing otherwise.
 */
export function NotificationsMenu() {
  const { t } = useLanguage();
  const { available, state, busy, enable, disable } = usePushDevice();
  if (!available || !state) return null;

  const Icon = state === "on" ? Bell : BellOff;
  // The icon is decorative, so the on or off state goes in the name.
  const label =
    state === "on" || state === "off"
      ? `${t("pushMenuLabel")}: ${t(EXPLANATIONS[state])}`
      : t("pushMenuLabel");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        data-cy="shell-push-menu"
        className={MENU_TRIGGER_CLASS}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-w-72"
        data-cy="shell-push-options"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel
            data-cy="shell-push-state"
            className="whitespace-normal"
          >
            {t(EXPLANATIONS[state])}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        {state === "off" && (
          <DropdownMenuItem
            data-cy="shell-push-turn-on"
            disabled={busy}
            onClick={() => void enable()}
          >
            {t("pushOptInEnable")}
          </DropdownMenuItem>
        )}
        {state === "on" && (
          <DropdownMenuItem
            data-cy="shell-push-turn-off"
            disabled={busy}
            onClick={() => void disable()}
          >
            {t("pushMenuTurnOff")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

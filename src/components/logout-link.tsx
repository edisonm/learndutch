"use client";

import { useI18n } from "@/i18n/provider";
import { clearCurrentUser } from "@/lib/current-user";

/**
 * Clears the local account marker (so the next person on a shared device does
 * not see this user's data) and then drops the session cookie server-side.
 * A plain link cannot do the first part, hence a small client component.
 */
export function LogoutLink() {
  const { t } = useI18n();

  return (
    <button
      type="button"
      className="nav-link nav-button"
      onClick={() => {
        clearCurrentUser();
        // A full navigation is required: the route handler clears the cookie
        // and must not be treated as a client-side page transition.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/api/logout");
      }}
    >
      {t("nav.logout")}
    </button>
  );
}

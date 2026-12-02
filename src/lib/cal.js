import { siteConfig } from "@/config/site";

/*
 * Cal.com's booking popup for siteConfig.menuActions.calLink, shared by every button that books a
 * call (the menu's "Schedule a call", Other services' "Book a call"). Its script is only fetched
 * the first time one of them asks — and only once. Until it's in (or if it's blocked or offline),
 * the buttons stay plain links to the booking page.
 */

const NAMESPACE = "call";
const CONFIG = { layout: "month_view", useSlotsViewOnSmallScreen: "true", theme: "auto" };

let loading = null;

/** Cal's API, themed to the site; rejects when the script can't load (the next call tries again) */
export function loadCal() {
  loading ??= import("@calcom/embed-react")
    .then(({ getCalApi }) => getCalApi({ namespace: NAMESPACE }))
    .then((cal) => {
      cal("ui", {
        cssVarsPerTheme: {
          light: { "cal-brand": siteConfig.colors.brand },
          dark: { "cal-brand": siteConfig.colors.background },
        },
        hideEventTypeDetails: false,
        layout: "month_view",
      });
      return cal;
    })
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

/** Opens the booking popup with the API loadCal() gave */
export function openCal(cal) {
  cal("modal", { calLink: siteConfig.menuActions.calLink, config: CONFIG });
}

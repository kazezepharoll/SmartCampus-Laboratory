/** Institution details live here so the app can be rebranded in one place. */
export const site = {
  name: "Smart Campus Lab",
  institution: "Cavendish University Zambia",
  /** The headline on the home page. */
  headline: "Cavendish Smart Campus Laboratory",
  timeZone: "Africa/Lusaka",
  /** Zambia has no daylight saving, so a fixed offset is safe for parsing form input. */
  utcOffset: "+02:00",
};

const dt = new Intl.DateTimeFormat("en-GB", { timeZone: site.timeZone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const d = new Intl.DateTimeFormat("en-GB", { timeZone: site.timeZone, day: "numeric", month: "short", year: "numeric" });
const t = new Intl.DateTimeFormat("en-GB", { timeZone: site.timeZone, hour: "2-digit", minute: "2-digit" });
export const fmtDateTime = (v: Date | string) => dt.format(new Date(v));
export const fmtDate = (v: Date | string) => d.format(new Date(v));
export const fmtTime = (v: Date | string | number) => t.format(new Date(v));

/** Hour of day (0-24, fractional) and weekday in the campus time zone. */
export function campusClock(at: Date) {
  const shifted = new Date(at.getTime() + 2 * 3600_000);
  return { hour: shifted.getUTCHours() + shifted.getUTCMinutes() / 60, weekday: shifted.getUTCDay() };
}

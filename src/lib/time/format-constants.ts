export const TIME_ZONE = "Asia/Singapore";
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MS_PER_DAY = 86_400_000;
// No prototype, so a currency code such as "constructor" is not found as an inherited property.
export const CURRENCY_PREFIX: Record<string, string> = Object.assign(Object.create(null) as Record<string, string>, { SGD: "S$" });

export const PARTS_FORMAT = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

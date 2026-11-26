const MONTH_NUMBERS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "12 Feb 2016" -> "2016-02-12", the form the register uses.
export function toIsoDate(text: string): string {
  const [day, month, year] = text.split(" ");
  const monthNumber = MONTH_NUMBERS.indexOf(month) + 1;
  if (!day || !year || monthNumber < 1) throw new Error("Seed bug: bad date " + text);
  return year + "-" + String(monthNumber).padStart(2, "0") + "-" + day.padStart(2, "0");
}

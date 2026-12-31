import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import type { SentrowebSearch } from "./types";

// The form must show exactly this country and date of birth, or none. An entity's form has no field for the date, which reads as none.
export async function verifyDetails({ page }: SentrowebTab, { country, dateOfBirth }: Pick<SentrowebSearch, "country" | "dateOfBirth">): Promise<void> {
  const shown = await page
    .evaluate((form) => {
      const list = document.querySelector(form.countryShown);
      return list && { country: list.classList.contains(form.countryNoneClass) ? "" : (list.textContent ?? "").replace(/\s+/g, " ").trim(), dateOfBirth: document.querySelector<HTMLInputElement>(form.dateOfBirth)?.value ?? "" };
    }, FORM)
    .catch(() => null);
  if (!shown || shown.country !== (country ?? "") || shown.dateOfBirth !== (dateOfBirth ?? "")) throw new SentrowebError("LAYOUT_CHANGED");
}

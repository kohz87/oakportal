import { FORM } from "./selectors";
import type { SentrowebTab } from "./session-types";

// Whether the box with this label is ticked, or null when the form has none.
export async function readBox({ page }: SentrowebTab, label: string): Promise<boolean | null> {
  return page.evaluate(
    (form, wanted) => {
      const box = [...document.querySelectorAll(form.box)].find((one) => (one.querySelector(form.boxLabel)?.textContent ?? "").replace(/\s+/g, " ").trim() === wanted);
      return box ? box.classList.contains(form.boxTickedClass) : null;
    },
    FORM,
    label,
  );
}

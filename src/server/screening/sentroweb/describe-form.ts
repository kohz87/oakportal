import { isAt } from "./is-at";
import { DIALOG, FORM, PATHS } from "./selectors";
import type { SentrowebTab } from "./session-types";

// How the search form is built, for the log when a step fails: names of classes and numbers, never a text, a value or an address.
export async function describeForm(tab: SentrowebTab): Promise<unknown> {
  const raw = await tab.page
    .evaluate(
      (form, dialog) => {
        const classes = (selector: string) => [...document.querySelectorAll(selector)].map((one) => String(one.className));
        return {
          dialogs: classes(dialog),
          boxes: classes(form.box),
          submit: classes(form.submit),
          nameLength: document.querySelector<HTMLInputElement>(form.name)?.value.length ?? -1,
          hasDateOfBirth: document.querySelector(form.dateOfBirth) !== null,
          hasCountry: document.querySelector(form.country) !== null,
        };
      },
      FORM,
      DIALOG.root,
    )
    .catch(() => null);
  if (!raw) return "unreadable";
  const plain = (all: string[]) => all.slice(0, 6).map((one) => one.split(/\s+/).filter((word) => /^[a-z][a-z-]{0,23}$/.test(word)).slice(0, 12).join(" "));
  return { ...raw, page: isAt(tab, PATHS.main) ? "main" : isAt(tab, PATHS.signIn) ? "sign-in" : "other", dialogs: plain(raw.dialogs), boxes: plain(raw.boxes), submit: plain(raw.submit) };
}

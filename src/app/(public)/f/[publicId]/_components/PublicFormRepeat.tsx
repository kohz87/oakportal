import { Button } from "@/components/ui/Button";
import { countEntries } from "@/server/forms/repeat/count-entries";
import { isRepeatUnsupported } from "@/server/forms/repeat/is-repeat-unsupported";
import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import type { EntryIdState } from "@/server/forms/public/entry-id-state";
import { ENTRY_HARD_MAX } from "@/server/forms/repeat/entry-hard-max";
import { repeatAnchorId } from "@/server/forms/public/repeat-anchor-id";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { isStaticField } from "@/server/forms/public/static-field-types";
import { initialEntryTotal } from "@/server/forms/repeat/initial-entry-total";
import { PublicFormRepeatEntry } from "./PublicFormRepeatEntry";
import { PublicFormRepeatTotal } from "./PublicFormRepeatTotal";

export interface PublicFormRepeatProps {
  section: RepeatSection<PublicFormField>;
  answers: Record<string, unknown>;
  fieldErrors: Record<string, string>;
  idState: Record<string, EntryIdState[]>;
  /** The stamp of this section's saved ID numbers, posted back with the page. */
  idStamp?: string;
  entriesUrl: string;
  uploadUrl: string;
  /** Today (Singapore), for a date box's bounds. */
  today?: string;
  /** True when the page was opened from a saved draft. */
  hasDraft?: boolean;
  /** Staff preview: each question shows its show or hide rule and any warning, as outside a section. */
  preview?: boolean;
  ruleKeys: ReadonlySet<string>;
  /** The key of the first wrong question (an entry's is "key#n"): it takes focus when the page opens. */
  focusKey?: string | null;
}

// A repeating section on the public page: its entries, the running total, and the add button. Works with no script: the add and
// remove buttons post the whole page to the entries route, which answers with the page again.
export function PublicFormRepeat({ section, answers, fieldErrors, idState, idStamp = "", entriesUrl, uploadUrl, today, hasDraft = false, preview = false, ruleKeys, focusKey = null }: PublicFormRepeatProps) {
  const { settings } = section;
  const startKey = section.start.key;
  const count = Math.max(settings.minItems, Math.min(ENTRY_HARD_MAX, countEntries(section, answers)));
  const maxItems = settings.maxItems ?? ENTRY_HARD_MAX;
  const entries = Array.from({ length: count }, (_, entry) => entry);
  const members = section.fields.filter((member) => !isStaticField(member.type) && !isRepeatUnsupported(member.type));
  const headingId = repeatAnchorId(startKey) + "-title";
  return (
    <section className="pub-rep" id={repeatAnchorId(startKey)} aria-labelledby={section.start.label?.trim() ? headingId : undefined}>
      {section.start.label?.trim() ? (
        <h3 id={headingId} className="pub-rep-title">
          {section.start.label}
        </h3>
      ) : null}
      {section.start.helpText ? <p className="foot-note">{section.start.helpText}</p> : null}
      {fieldErrors[startKey] ? (
        <p role="alert" className="foot-note">
          {fieldErrors[startKey]}
        </p>
      ) : null}
      <input type="hidden" name={"repeat:" + startKey} value={count} />
      <input type="hidden" name={"idstamp:" + startKey} value={idStamp} />
      {entries.map((entry) => (
        <PublicFormRepeatEntry
          key={entry}
          section={section}
          entry={entry}
          answers={answers}
          fieldErrors={fieldErrors}
          idState={idState}
          uploadUrl={uploadUrl}
          today={today}
          hasDraft={hasDraft}
          entriesUrl={entriesUrl}
          canRemove={count > settings.minItems}
          preview={preview}
          ruleKeys={ruleKeys}
          focusKey={focusKey}
        />
      ))}
      {settings.total && members.length > 0 ? (
        <PublicFormRepeatTotal
          startKey={startKey}
          fieldKey={settings.total.fieldKey}
          label={settings.total.label}
          suffix={settings.total.suffix}
          target={settings.total.target}
          initial={initialEntryTotal(section, answers, count)}
        />
      ) : null}
      {count < maxItems ? (
        <Button type="submit" name="entry" value={"add:" + startKey} formAction={entriesUrl} formNoValidate icon="plus">
          {settings.addLabel}
        </Button>
      ) : null}
    </section>
  );
}

import type { RepeatSection } from "@/server/forms/repeat/repeat-types";
import { entryFieldKey } from "@/server/forms/repeat/entry-field-key";
import { isRepeatUnsupported } from "@/server/forms/repeat/is-repeat-unsupported";
import { entryContext } from "@/server/forms/repeat/entry-context";
import { readEntryValue } from "@/server/forms/repeat/read-entry-value";
import { Button } from "@/components/ui/Button";
import type { EntryIdState } from "@/server/forms/public/entry-id-state";
import { repeatAnchorId } from "@/server/forms/public/repeat-anchor-id";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormCell } from "./PublicFormCell";
import { PublicFormFieldRow } from "./PublicFormFieldRow";

export interface PublicFormRepeatEntryProps {
  section: RepeatSection<PublicFormField>;
  entry: number;
  answers: Record<string, unknown>;
  fieldErrors: Record<string, string>;
  idState: Record<string, EntryIdState[]>;
  uploadUrl: string;
  today?: string;
  hasDraft?: boolean;
  entriesUrl: string;
  canRemove: boolean;
  preview?: boolean;
  ruleKeys: ReadonlySet<string>;
  focusKey?: string | null;
}

// One entry of a repeating section: its heading with Remove, then each question with the entry's own key ("name#1"), in a cell with its width.
export function PublicFormRepeatEntry({ section, entry, answers, fieldErrors, idState, uploadUrl, today, hasDraft = false, entriesUrl, canRemove, preview = false, ruleKeys, focusKey = null }: PublicFormRepeatEntryProps) {
  const itemLabel = section.settings.itemLabel ?? "Entry";
  const title = itemLabel + " " + (entry + 1);
  const startKey = section.start.key;
  // What is answered in this entry (and outside the section), for a date box whose bounds depend on another date.
  const entryAnswers = entryContext(section, answers, entry);
  return (
    <div className="pub-rep-entry" role="group" aria-label={title} id={repeatAnchorId(startKey, entry)}>
      <div className="pub-rep-head">
        <b>{title}</b>
        {canRemove ? (
          <Button type="submit" size="sm" name="entry" value={"remove:" + startKey + ":" + entry} formAction={entriesUrl} formNoValidate aria-label={"Remove " + title}>
            Remove
          </Button>
        ) : null}
      </div>
      {section.fields
        .filter((member) => !isRepeatUnsupported(member.type))
        .map((member) => {
          const entryKey = entryFieldKey(member.key, entry);
          const cleared = idState[member.key]?.[entry] === "cleared";
          const row = (
            <PublicFormFieldRow
              field={{ ...member, key: entryKey }}
              value={readEntryValue(member.type, answers[member.key], entry)}
              answers={entryAnswers}
              today={today}
              hasDraft={hasDraft}
              uploadUrl={uploadUrl}
              focusFirst={entryKey === focusKey}
              hasStoredId={idState[member.key]?.[entry] === "stored"}
              note={preview && member.ruleSummary ? "Staff note: " + member.ruleSummary : null}
              warning={preview && member.conditionUnsupported ? "Staff note: this question has a show or hide rule that Oakportal cannot check." : null}
              error={fieldErrors[entryKey] ?? (cleared ? "Enter your ID number again." : null)}
            />
          );
          // Each question sits in the same cell as on the page, so its width and new-row setting apply inside the entry.
          return (
            <PublicFormCell key={entryKey} field={{ ...member, key: entryKey }} rule={ruleKeys.has(member.key)}>
              {row}
            </PublicFormCell>
          );
        })}
    </div>
  );
}

import { KeyValue } from "@/components/ui/KeyValue";
import type { RepeatEntries } from "@/server/forms/repeat/build-repeat-entries";

// The entries of a repeating section on the staff response or draft page: each entry is its own card, titled "Director 2"; a drawn signature is the picture.
export function RepeatEntryCards({ data }: { data: RepeatEntries }) {
  if (data.entries.length === 0) return null;
  return (
    <div className="rsp-repeat">
      <h3 className="rsp-title">{data.title}</h3>
      {data.entries.map((entry) => (
        <div key={entry.number} className="rsp-entry" role="group" aria-label={entry.title}>
          <p className="rsp-entry-title">{entry.title}</p>
          <KeyValue
            pairs={entry.rows.map((row) => {
              // A drawn signature shows as the picture, as it does outside a section.
              const value = row.signatureSrc ? (
                <figure className="frm-signature">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a stored data URL, nothing to optimise */}
                  <img src={row.signatureSrc} alt={"Signature: " + row.label} loading="lazy" />
                </figure>
              ) : row.note ? (
                <>
                  {row.value}
                  <span className="foot-note">{" " + row.note}</span>
                </>
              ) : (
                row.value
              );
              return [row.label, value] as const;
            })}
          />
        </div>
      ))}
    </div>
  );
}

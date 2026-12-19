"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { cx } from "@/components/ui/cx";
import { Button, TextInput } from "@/components/ui";
import { buildEnvelopeListHref } from "../_lib/envelope-list-href";
import type { EnvelopeListParams } from "../_lib/read-envelope-list-params";
import { readSavedViews } from "../_lib/read-saved-views";
import { MAX_SAVED_VIEWS, type SavedView } from "../_lib/saved-view-schema";
import { writeSavedViews } from "../_lib/write-saved-views";

export interface EsigningSavedViewsProps {
  params: EnvelopeListParams;
  storageKey: string;
}

// Named views of the envelope list (tab, search, company and table or cards). They show as chips; the current filters can
// be saved under a name. They are read after the page loads, so the first paint matches the server.
export function EsigningSavedViews({ params, storageKey }: EsigningSavedViewsProps) {
  const [views, setViews] = useState<SavedView[]>([]);
  const [name, setName] = useState("");
  useEffect(() => setViews(readSavedViews(storageKey)), [storageKey]);

  function update(next: SavedView[]) {
    setViews(next);
    writeSavedViews(storageKey, next);
  }
  function save(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim().slice(0, 40);
    if (!trimmed) return;
    const entry: SavedView = { name: trimmed, tab: params.tab, q: params.q, company: params.company, view: params.view };
    update([...views.filter((v) => v.name !== trimmed), entry].slice(-MAX_SAVED_VIEWS));
    setName("");
  }
  const isCurrent = (v: SavedView) => v.tab === params.tab && v.q === params.q && v.company === params.company && v.view === params.view;
  return (
    <div className="tools">
      {views.length > 0 ? (
        <div className="chips" role="group" aria-label="Saved views">
          {views.map((v) => (
            <span key={v.name} className="acts">
              <Link
                href={buildEnvelopeListHref(params, { tab: v.tab, q: v.q, company: v.company, view: v.view })}
                className={cx("chip", isCurrent(v) && "on")}
                aria-current={isCurrent(v) ? "page" : undefined}
              >
                {v.name}
              </Link>
              <Button size="sm" variant="ghost" aria-label={"Remove the view " + v.name} title={"Remove the view " + v.name} onClick={() => update(views.filter((x) => x.name !== v.name))}>
                Remove
              </Button>
            </span>
          ))}
        </div>
      ) : (
        <span className="foot-note">Save the current filters as a named view to come back to them quickly.</span>
      )}
      <form className="acts" onSubmit={save}>
        <TextInput name="viewName" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name this view" maxLength={40} aria-label="View name" />
        <Button type="submit" size="sm" disabled={name.trim() === ""}>
          Save view
        </Button>
      </form>
    </div>
  );
}

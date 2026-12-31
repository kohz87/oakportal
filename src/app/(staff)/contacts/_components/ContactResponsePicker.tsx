"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink, Card, ListRow, TextInput } from "@/components/ui";
import { dateText } from "@/lib/labels/date-text";
import type { ContactResponseRow } from "@/server/contacts/from-response/list-contact-responses";
import { searchContactResponsesAction } from "../actions/search-contact-responses-action";

// The form submissions, newest first, to fill in Add contact from. One that has its contact already leads there instead.
export function ContactResponsePicker({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ text: string; rows: ContactResponseRow[] | null }>({ text: "", rows: [] });
  const [ready, setReady] = useState(false);
  const text = query.trim();
  // Searched after a short pause, and the late answer to an old text is dropped.
  useEffect(() => {
    let stale = false;
    const answer = (rows: ContactResponseRow[] | null) => {
      if (stale) return;
      setFound({ text, rows });
      setReady(true);
    };
    const timer = setTimeout(() => searchContactResponsesAction(text).then((result) => answer(result.ok ? result.rows : null), () => answer(null)), text ? 200 : 0);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [text]);
  const rows = found.rows ?? [];
  const note = !ready || found.text !== text ? "Searching…" : found.rows === null ? "The submissions could not be loaded. Try again." : rows.length === 0 ? (text ? "No submission matches." : "There are no form submissions yet.") : rows.length === 20 ? "The newest 20. Search to find an older one." : "";
  return (
    <Card
      title="Choose a form submission"
      subtitle="Its answers fill in this page. Nothing is saved until you press Create contact."
      actions={
        <Button type="button" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <TextInput className="contact-response-search" aria-label="Search by name, email or form" placeholder="Search by name, email or form" value={query} maxLength={100} autoFocus onChange={(event) => setQuery(event.target.value)} />
      <div className="list">
        {rows.map((row) => (
          <ListRow
            key={row.id}
            title={row.name}
            subtitle={[row.formTitle, dateText(row.submittedAt), row.isLinked ? "already linked to a contact" : row.email].filter(Boolean).join(" · ")}
            right={
              row.isLinked ? (
                row.contactId ? <ButtonLink size="sm" href={"/contacts/" + row.contactId} aria-label={"Open the contact of " + row.name}>Open contact</ButtonLink> : null
              ) : (
                <ButtonLink size="sm" href={"/contacts/new?response=" + row.id} prefetch={false} aria-label={"Use the submission of " + row.name} onClick={onClose}>
                  Use
                </ButtonLink>
              )
            }
          />
        ))}
      </div>
      <p className="mut" role="status">
        {note}
      </p>
    </Card>
  );
}

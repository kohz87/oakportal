"use client";

import { useState } from "react";
import { Button, Pill } from "@/components/ui";
import { groupMissingByCompany } from "../_lib/group-missing-by-company";
import type { RunRow } from "../_lib/wizard-types";
import { RequestMissingForm } from "./RequestMissingForm";

// Companies whose drafts still have empty fields, each with a Request missing items button that opens a prefilled request.
export function RequestMissingPanel({ rows }: { rows: RunRow[] }) {
  const groups = groupMissingByCompany(rows);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sent, setSent] = useState<string[]>([]);
  if (groups.length === 0) return null;
  const open = groups.find((group) => group.companyId === openId);
  return (
    <div className="stack">
      <div className="list">
        {groups.map((group) => (
          <div key={group.companyId} className="li">
            <span className="a">
              <b>{group.companyName}</b>
              <span>{group.missing.length + (group.missing.length === 1 ? " field has" : " fields have") + " no data"}</span>
            </span>
            {sent.includes(group.companyId) ? (
              <Pill tone="green">Request sent</Pill>
            ) : (
              <Button size="sm" icon="send" onClick={() => setOpenId(group.companyId)}>
                Request missing items
              </Button>
            )}
          </div>
        ))}
      </div>
      {open ? (
        <RequestMissingForm
          key={open.companyId}
          companyId={open.companyId}
          companyName={open.companyName}
          missing={open.missing}
          onCancel={() => setOpenId(null)}
          onSent={() => {
            setSent((previous) => (previous.includes(open.companyId) ? previous : [...previous, open.companyId]));
            setOpenId(null);
          }}
        />
      ) : null}
    </div>
  );
}

"use client";

import { useContext, useState } from "react";
import { ResolutionItems } from "@/components/resolutions/ResolutionItems";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/useToast";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { listClauseChoicesAction } from "../../../../_shared/actions/list-clause-choices-action";
import { saveTemplateResolutionsAction } from "../actions/save-template-resolutions-action";
import { TemplateVersionContext } from "./template-version-context";

export interface TemplateResolutionsCardProps {
  templateId: string;
  /** The resolutions the template has now; null while it has none. */
  start: ResolutionList | null;
  takesSubject: boolean;
  canEdit: boolean;
}

const NONE: ResolutionList = { subject: "", items: [] };

// The resolutions each new document of this template starts with, from the standard clauses or in own words. Saved by itself, as a version of the template.
export function TemplateResolutionsCard({ templateId, start, takesSubject, canEdit }: TemplateResolutionsCardProps) {
  const { toast } = useToast();
  const token = useContext(TemplateVersionContext);
  const [list, setList] = useState(start ?? NONE);
  const [saved, setSaved] = useState(list);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = JSON.stringify(list) !== JSON.stringify(saved);
  const save = async () => {
    setSaving(true);
    setError(null);
    const result = await token
      .save((seenVersion) => saveTemplateResolutionsAction({ templateId, seenVersion, list }), (done) => (done.ok ? done.version : undefined))
      .catch(() => ({ ok: false as const, error: "Oakportal could not be reached. Check your connection and try again." }));
    setSaving(false);
    if (!result.ok) return setError(result.error);
    setSaved(list);
    toast("Resolutions saved.");
  };
  return (
    <Card id="resolutions" title="Resolutions in this template" subtitle="Each new document starts with these, in the section that repeats for resolutions. They can be changed for each document.">
      <ResolutionItems list={list} takesSubject={takesSubject} editable disabled={!canEdit || saving} loadClauses={listClauseChoicesAction} onChange={(next) => setList(next)} />
      {canEdit ? null : <p className="sub">Only people who can change templates can change these.</p>}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {canEdit ? (
        <div className="tpl-save-row">
          <span className="tpl-status" role="status">
            {changed ? "Not saved yet." : ""}
          </span>
          <Button disabled={!changed || saving} onClick={() => void save()}>
            {saving ? "Saving…" : "Save resolutions"}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

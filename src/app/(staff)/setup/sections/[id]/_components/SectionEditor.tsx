"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink, PageHead, Pill, UnsavedChangesGuard, useToast } from "@/components/ui";
import { LibraryEditor } from "@/components/editor/LibraryEditor";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { ZoomControl } from "@/components/editor/sheets/ZoomControl";
import { selectedSignature } from "@/components/editor/selected-signature";
import type { SeenZoom } from "@/lib/templates/sheets/sheet-zoom";
import type { SectionUsers } from "@/server/templates/library/list-section-users";
import { SignatureSettings } from "../../../templates/[id]/_components/SignatureSettings";
import { sectionUsersText } from "../../_lib/section-users-text";
import type { SectionValues } from "../_lib/section-values";
import { useSectionForm } from "../_lib/use-section-form";
import { PublishDialog } from "./PublishDialog";
import { SectionFactsCard } from "./SectionFactsCard";
import { SectionPageMenu } from "./SectionPageMenu";
import { SectionSettingsCard } from "./SectionSettingsCard";
import { SectionUsedInCard } from "./SectionUsedInCard";
import { WordFileNotice } from "./WordFileNotice";

export interface SectionEditorProps {
  id: string;
  /** Its published name. */
  title: string;
  loaded: SectionValues;
  /** Its words when they are kept only as HTML (old-section-text.ts). */
  oldText: string | null;
  /** Set while the published section is a Word file: why it can't be converted, or null with the Convert button. */
  word: { problem: string | null; tryAgain: boolean; convert: ReactNode } | null;
  hasDraft: boolean;
  version: number;
  draftSavedAt: string | null;
  users: SectionUsers;
  /** The other sections of the library, to put in this one. */
  sections: readonly PartialOption[];
  /** False for a person who may only look: the wording and what is set, with nothing to change. */
  canUpdate: boolean;
  /** Whether the person may move it to the recycle bin. */
  canDelete: boolean;
  preview: ReactNode;
}

// The page of one section of the library: its settings and where it is used at the left, its wording at the right, and Publish at the foot.
export function SectionEditor({ id, title, loaded, oldText, word, hasDraft, version, draftSavedAt, users, sections, canUpdate, canDelete, preview }: SectionEditorProps) {
  const { toast } = useToast();
  const { values, open, set, dirty, error, pending, resets, save } = useSectionForm({ id, loaded, hasDraft, version, draftSavedAt });
  const [asking, setAsking] = useState(false);
  const [seen, setSeen] = useState<SeenZoom | null>(null);
  const used = sectionUsersText(users);
  const settled = word ? "Still a Word file. Write its wording here, then publish it." : "Published. Documents already made never change.";
  const isOld = oldText !== null && !hasDraft;
  const publish = () => {
    setAsking(false);
    save("publish", () => toast("Published."));
  };
  const askToPublish = () => {
    if (values.label.trim() === "") toast("Give the section a name first.");
    else if (used === "") publish();
    else setAsking(true);
  };
  return (
    <>
      <UnsavedChangesGuard dirty={dirty} />
      <PageHead
        back="/setup/sections"
        title={title}
        subtitle={used === "" ? "Not used in a template yet" : "Used in " + used}
        actions={
          <>
            {word ? <Pill tone="amber">Word file</Pill> : null}
            {version > 1 ? <ButtonLink href={"/setup/sections/" + id + "/history"}>History</ButtonLink> : null}
            <SectionPageMenu id={id} title={title} values={values} onChange={set} hasDraft={hasDraft} canUpdate={canUpdate} canDelete={canDelete} preview={preview} />
          </>
        }
      />
      {word ? <WordFileNotice problem={word.problem} tryAgain={word.tryAgain} convert={word.convert} canUpdate={canUpdate} /> : null}
      <LibraryEditor
        key={resets}
        initial={values.contentJson}
        oldText={oldText}
        onOpened={(json) => open(JSON.stringify(json))}
        onChange={(json) => set({ contentJson: JSON.stringify(json) })}
        sections={sections}
        canEdit={canUpdate}
        numbered={values.settings.numbered}
        numberStop={values.settings.numberStop}
        repeat={values.settings.repeat}
        heading={values.header ?? ""}
        onSeen={setSeen}
        side={(editor) => {
          const signature = canUpdate && editor && selectedSignature(editor.state);
          return (
            <>
              {editor && signature ? <SignatureSettings editor={editor} signature={signature} /> : null}
              {canUpdate ? <SectionSettingsCard values={values} onChange={set} /> : <SectionFactsCard values={values} />}
              <SectionUsedInCard users={users} />
            </>
          );
        }}
      />
      {canUpdate ? (
        <div className="tpl-save-row tpl-lib-save stuck">
          {error ? (
            <p className="form-error tpl-status" role="alert">{error}</p>
          ) : (
            <p className="tpl-status" role="status">{isOld ? "Older text. Check it, then publish it, so that templates can print it." : dirty || hasDraft ? "Not published yet." : settled}</p>
          )}
          <ZoomControl seen={seen} />
          {dirty ? <Button disabled={pending} onClick={() => save("draft", () => toast("Draft saved."))}>Save draft</Button> : null}
          <Button variant="primary" disabled={pending || !(dirty || hasDraft || isOld)} onClick={askToPublish}>Publish</Button>
        </div>
      ) : (
        <div className="tpl-zoom-row">
          <ZoomControl seen={seen} />
        </div>
      )}
      <PublishDialog open={asking} users={users} onConfirm={publish} onCancel={() => setAsking(false)} />
    </>
  );
}

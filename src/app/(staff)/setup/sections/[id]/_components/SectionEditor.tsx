"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink, PageHead, UnsavedChangesGuard, useToast } from "@/components/ui";
import { LibraryEditor } from "@/components/editor/LibraryEditor";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { selectedSignature } from "@/components/editor/selected-signature";
import type { SectionUsers } from "@/server/templates/library/list-section-users";
import { SignatureSettings } from "../../../templates/[id]/_components/SignatureSettings";
import { sectionUsersText } from "../../_lib/section-users-text";
import type { SectionValues } from "../_lib/section-values";
import { useSectionForm } from "../_lib/use-section-form";
import { PublishDialog } from "./PublishDialog";
import { SectionPageMenu } from "./SectionPageMenu";
import { SectionSettingsCard } from "./SectionSettingsCard";
import { SectionUsedInCard } from "./SectionUsedInCard";

export interface SectionEditorProps {
  id: string;
  /** Its published name. */
  title: string;
  loaded: SectionValues;
  hasDraft: boolean;
  version: number;
  draftSavedAt: string | null;
  users: SectionUsers;
  /** The other sections of the library, to put in this one. */
  sections: readonly PartialOption[];
  canUpdate: boolean;
  preview: ReactNode;
}

// The page of one section of the library: its settings and where it is used at the left, its wording at the right, and Publish at the foot.
export function SectionEditor({ id, title, loaded, hasDraft, version, draftSavedAt, users, sections, canUpdate, preview }: SectionEditorProps) {
  const { toast } = useToast();
  const { values, set, dirty, error, pending, resets, save } = useSectionForm({ id, loaded, hasDraft, version, draftSavedAt });
  const [asking, setAsking] = useState(false);
  const used = sectionUsersText(users);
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
            {version > 1 ? <ButtonLink href={"/setup/sections/" + id + "/history"}>History</ButtonLink> : null}
            <SectionPageMenu id={id} values={values} onChange={set} hasDraft={hasDraft} canUpdate={canUpdate} preview={preview} />
          </>
        }
      />
      <LibraryEditor
        key={resets}
        initial={values.contentJson}
        onChange={(json) => set({ contentJson: JSON.stringify(json) })}
        sections={sections}
        numbered={values.settings.numbered}
        numberStop={values.settings.numberStop}
        heading={values.header ?? ""}
        side={(editor) => {
          const signature = editor && selectedSignature(editor.state);
          return (
            <>
              {editor && signature ? <SignatureSettings editor={editor} signature={signature} /> : null}
              <SectionSettingsCard values={values} onChange={set} />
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
            <p className="tpl-status" role="status">{dirty || hasDraft ? "Not published yet." : "Published. Documents already made never change."}</p>
          )}
          {dirty ? <Button disabled={pending} onClick={() => save("draft", () => toast("Draft saved."))}>Save draft</Button> : null}
          <Button variant="primary" disabled={pending || !(dirty || hasDraft)} onClick={askToPublish}>Publish</Button>
        </div>
      ) : null}
      <PublishDialog open={asking} users={users} onConfirm={publish} onCancel={() => setAsking(false)} />
    </>
  );
}

"use client";

import type { ReactNode } from "react";
import { ButtonLink, KeyValue, PageHead, Pill } from "@/components/ui";
import { useSideHeight } from "@/components/editor/use-side-height";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { kindOfCategory } from "@/lib/templates/library/kind-of-category";
import { sectionStartLabel } from "@/lib/templates/library/section-start-label";
import type { SectionUsers } from "@/server/templates/library/list-section-users";
import { SectionMoreMenu } from "../../_components/SectionMoreMenu";
import { sectionUsersText } from "../../_lib/section-users-text";
import type { SectionValues } from "../_lib/section-values";
import { SectionUsedInCard } from "./SectionUsedInCard";

export interface WordSectionViewProps {
  id: string;
  title: string;
  version: number;
  loaded: SectionValues;
  /** The wording of the file, from our own renderer, which escapes every value. */
  html: string;
  users: SectionUsers;
  /** The Convert button, or null for a person who may only look. */
  convert: ReactNode;
  /** Whether the person may move it to the recycle bin. */
  canDelete: boolean;
}

// The page of a section that is still a Word file: what is set about it and where it is used at the left, the wording of the file on the sheet where the editor will stand, and Convert at the foot in the place of Publish.
export function WordSectionView({ id, title, version, loaded, html, users, convert, canDelete }: WordSectionViewProps) {
  const sideRef = useSideHeight();
  const { category, header, settings } = loaded;
  const used = sectionUsersText(users);
  return (
    <>
      <PageHead
        back="/setup/sections"
        title={title}
        subtitle={used === "" ? "Not used in a template yet" : "Used in " + used}
        actions={
          <>
            <Pill tone="amber">Word file</Pill>
            {version > 1 ? <ButtonLink href={"/setup/sections/" + id + "/history"}>History</ButtonLink> : null}
            {canDelete ? <SectionMoreMenu sectionId={id} name={title} afterBin="/setup/sections" /> : null}
          </>
        }
      />
      <div className="tpl-two tpl-lib">
        <div className="tpl-side" ref={sideRef}>
          <section className="card tpl-lib-card">
            <h2>Settings</h2>
            <KeyValue pairs={[["Kind", SECTION_KINDS[kindOfCategory(category)].label], ["Starts as", sectionStartLabel(settings.use)]]} />
            <p className="foot-note">Converting keeps these. After that you can change them here.</p>
          </section>
          <SectionUsedInCard users={users} />
        </div>
        <div className="tpl-editor">
          <div className="tpl-paper">
            {header ? (
              <p className={settings.numbered ? "tpl-num" : undefined} data-number={settings.numbered ? (settings.numberStop ? "1." : "1") : undefined}>
                {header}
              </p>
            ) : null}
            <div className="ProseMirror" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      </div>
      {convert ? (
        <div className="tpl-save-row tpl-lib-save stuck">
          <p className="tpl-status">This is still a Word file from Oakcloud. Convert it to edit it here.</p>
          {convert}
        </div>
      ) : null}
    </>
  );
}

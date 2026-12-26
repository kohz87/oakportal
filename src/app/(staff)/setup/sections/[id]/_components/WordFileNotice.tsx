import type { ReactNode } from "react";
import { Card } from "@/components/ui";

export interface WordFileNoticeProps {
  /** Why the file can't be converted, or null when it can. */
  problem: string | null;
  /** That is only because its file could not be read just now. */
  tryAgain: boolean;
  convert: ReactNode;
  canUpdate: boolean;
}

// Above the editor of a section that is still a Word file: why it can't be converted and what to do instead, or Convert beside a draft that is open.
export function WordFileNotice({ problem, tryAgain, convert, canUpdate }: WordFileNoticeProps) {
  return (
    <Card title="This section is still a Word file from Oakcloud" subtitle={problem ?? "Convert it to publish the wording of the file. The draft below stays."} actions={convert} className="tpl-word-note">
      {problem !== null && !tryAgain && canUpdate ? <p className="foot-note">Write the wording again below, then publish it. The Word version stays in the history.</p> : null}
    </Card>
  );
}

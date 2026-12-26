import { ConfirmDialog } from "@/components/ui";
import { joinNames } from "@/lib/labels/join-names";
import type { ChangedWording } from "../_lib/changed-wordings";

export type PublishQuestion = { about: "library"; changed: readonly ChangedWording[] } | { about: "automations"; names: readonly string[] };

export interface PublishQuestionsProps {
  question: PublishQuestion | null;
  pending: boolean;
  onYes: () => void;
  onNo: () => void;
}

// What somebody has to know before a publish: wording of the library that changed since they opened the page, or automations that would stop.
export function PublishQuestions({ question, pending, onYes, onNo }: PublishQuestionsProps) {
  if (question?.about === "library") {
    const { changed } = question;
    return (
      <ConfirmDialog open title="The library changed" confirmLabel="Publish" pending={pending} onConfirm={onYes} onCancel={onNo}>
        <p>{changed.length === 1 ? "This section has" : "These sections have"} other words since you opened this page. The paper shows them now.</p>
        <dl className="tpl-changed">
          {changed.map(({ name, label, words }) => (
            <div key={name}>
              <dt>{label}</dt>
              <dd>{words || "No words any more."}</dd>
            </div>
          ))}
        </dl>
      </ConfirmDialog>
    );
  }
  const names = question?.names ?? [];
  const many = names.length > 1 || /^[2-9]|^\d\d/.test(names[0] ?? "");
  return (
    <ConfirmDialog open={question !== null} title={many ? "Automations would stop" : "An automation would stop"} confirmLabel="Publish anyway" pending={pending} onConfirm={onYes} onCancel={onNo}>
      <p>
        {joinNames(names)} {many ? "are on and give" : "is on and gives"} this template the text of its resolutions. As you have it now it has no place for them, so {many ? "they" : "it"} would stop and say so. To keep {many ? "them" : "it"} running, set one
        section to print “For each resolution”, or change {many ? "the automations" : "the automation"} first.
      </p>
    </ConfirmDialog>
  );
}

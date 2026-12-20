import { CopyButton } from "@/app/(staff)/_shared/CopyButton";

// A small copy button for one answer, copying exactly the text shown. Nothing is shown when the answer is empty, so there is nothing to copy.
export function AnswerCopyButton({ text, label }: { text: string; label: string }) {
  if (text.trim() === "") return null;
  return (
    <span role="group" aria-label={"Copy " + label} className="answer-copy">
      <CopyButton text={text} label="Copy" noun="Answer" size="sm" />
    </span>
  );
}

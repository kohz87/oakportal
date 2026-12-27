const INTAKE_TEXT: Record<string, string> = {
  proposal: "Changes are in the intake inbox",
  proposalHandled: "A person handled this item first",
  proposalOtherCompany: "Changes are in the intake inbox. The item already had another company, which was left as it is",
};

const SCORE_PLACES: Record<string, { words: string; href: (id: string) => string }> = {
  companies: { words: "the company", href: (id) => "/companies/" + encodeURIComponent(id) },
  intake: { words: "the intake item", href: (id) => "/documents/intake?item=" + encodeURIComponent(id) },
  tasks: { words: "the task", href: (id) => "/tasks/" + encodeURIComponent(id) },
  vault: { words: "the vault document", href: (id) => "/documents/vault/" + encodeURIComponent(id) },
};

// The line under a finished step: what it made, with a link when the viewer may follow it.
export function stepOutput(
  step: { status: string; outputKind: string | null; outputRef: string | null; outputFrom?: string; outputOpen?: string; scoreJob?: { resource: string; resourceId: string | null; queued: boolean } | null },
  links: { responseHref: string | null; canSeeIntake: boolean; canSeeDocuments?: boolean; canSeeTasks?: boolean },
): { text: string; href: string | null } | null {
  if (step.status !== "SUCCEEDED") return null;
  if (step.outputKind === "aiReview") return { text: "Review written on the response", href: links.responseHref };
  const intake = INTAKE_TEXT[step.outputKind ?? ""];
  if (intake) {
    const href = links.canSeeIntake && step.outputRef ? "/documents/intake?item=" + encodeURIComponent(step.outputRef) : null;
    return { text: intake, href };
  }
  if (step.outputKind === "generatedDocument") {
    const href = links.canSeeDocuments && step.outputRef ? "/documents/generated/" + encodeURIComponent(step.outputRef) : null;
    return { text: "A draft document was prepared for a person to check" + (step.outputFrom ? ". " + step.outputFrom : "") + (step.outputOpen ? ". " + step.outputOpen.replace(/\.$/, "") : ""), href };
  }
  if (step.outputKind === "task") {
    const href = links.canSeeTasks && step.outputRef ? "/tasks/" + encodeURIComponent(step.outputRef) : null;
    return { text: "A task was started", href };
  }
  if (step.outputKind === "scoreJobLink") {
    const said = step.scoreJob?.queued ? "Handed to Score, where it waits its turn" : "Handed to Score";
    const place = step.scoreJob ? SCORE_PLACES[step.scoreJob.resource] : undefined;
    const id = step.scoreJob?.resourceId;
    return place && id ? { text: said + ". Open " + place.words, href: place.href(id) } : { text: said, href: null };
  }
  if (step.outputKind === "none") return { text: "Nothing needed to change", href: null };
  return null;
}

import { ButtonLink, EmptyState } from "@/components/ui";

// What stands in place of an agreement's letter before it is made: it is made from the agreement, not from Generate documents.
export function LetterNotMade({ agreement }: { agreement: { id: string; canOpen: boolean } }) {
  return (
    <EmptyState
      title="This letter is not made yet"
      description={"It is made from its service agreement. " + (agreement.canOpen ? "Open the agreement and press Render letter." : "Ask someone who can open the agreement to press Render letter there.")}
      action={agreement.canOpen ? <ButtonLink href={"/money/agreements/" + agreement.id}>Open the agreement</ButtonLink> : undefined}
    />
  );
}

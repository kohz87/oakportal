// Identity admin — raw client sanctioned by CONTRACTS §2
import type { InviteMailInput } from "./build-invite-mail";

// The notice for someone who already has an account and is added to another workspace. It has no link.
export function buildAddedMail(input: Omit<InviteMailInput, "link">): { subject: string; text: string } {
  return {
    subject: "You now have access to " + input.workspaceName + " on Oakportal",
    text:
      "Hello " + input.name + ",\n\n" +
      input.inviterName + " has added you to " + input.workspaceName + " on Oakportal.\n" +
      "Sign in with your existing password to see it.",
  };
}

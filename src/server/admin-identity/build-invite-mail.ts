// Identity admin — raw client sanctioned by CONTRACTS §2 
export type InviteMailInput = {
  name: string;
  inviterName: string;
  workspaceName: string;
  link: string;
};

// The set-password email for a new account. The link carries the reset token.
export function buildInviteMail(input: InviteMailInput): { subject: string; text: string } {
  return {
    subject: "You are invited to " + input.workspaceName + " on Oakportal",
    text:
      "Hello " + input.name + ",\n\n" +
      input.inviterName + " has invited you to " + input.workspaceName + " on Oakportal.\n" +
      "Set your password with this link within 30 minutes:\n\n" + input.link + "\n\n" +
      "If you were not expecting this invitation, ignore this email.",
  };
}

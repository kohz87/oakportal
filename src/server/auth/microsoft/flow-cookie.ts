// What the short-lived flow cookie carries from the start of a Microsoft sign-in to its callback.
export type MicrosoftFlow = {
  state: string;
  nonce: string;
  verifier: string;
  tenantId: string;
  clientId: string;
  redirectUri: string;
  next: string;
};

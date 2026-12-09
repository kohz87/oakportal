// The Microsoft 365 connector sign-in uses: the app registration and the workspaces that switched sign-in on.
export type SignInConnector = {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  /** Every workspace with sign-in on: where a refusal is written to the audit log. */
  workspaceIds: string[];
};

export type SignInConnectorResult = { ok: true; connector: SignInConnector } | { ok: false; reason: "off" | "mismatch"; workspaceIds: string[] };

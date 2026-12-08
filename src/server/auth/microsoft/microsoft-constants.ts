// Microsoft 365 sign-in: the two routes, the flow cookie and the fixed limits.
export const MS_START_PATH = "/auth/microsoft/start";
export const MS_CALLBACK_PATH = "/auth/microsoft/callback";
export const MS_LOGIN_BASE = "https://login.microsoftonline.com";
// The older form of a tenant's issuer, which some tokens carry in idp for the tenant's own members.
export const MS_STS_BASE = "https://sts.windows.net";
export const MS_FLOW_COOKIE = "op_ms_flow";
// The flow cookie is a signed token with its own audience. verifySessionToken refuses any token that has an audience, so it can never pass for a session token.
export const MS_FLOW_AUDIENCE = "oakportal-microsoft-flow";
export const MS_FLOW_TTL_SECONDS = 600;
export const MS_CLOCK_SKEW_SECONDS = 60;
export const MS_TIMEOUT_MS = 10_000;
// Page: https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc (openid, profile and email are the OpenID Connect scopes)
export const MS_SCOPE = "openid profile email";
// Every refusal shows one of these on the login page (?ms=<key>); Microsoft's own error text is never shown.
export const MS_MESSAGES = {
  failed: "Microsoft sign-in did not work. Sign in with your password, or ask an admin.",
  https: "Microsoft sign-in needs this site to be opened on its https address. Sign in with your password, or ask an admin.",
  setup: "Microsoft sign-in is set up differently in two workspaces. Ask an admin to make them match.",
  limit: "Too many attempts. Try again in 15 minutes.",
} as const;
export type MsMessageKey = keyof typeof MS_MESSAGES;

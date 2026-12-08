// Thrown by verifyIdToken for a guest account (an id_token whose idp is not its issuer): only the tenant's own members sign in.
export class GuestAccountError extends Error {
  override name = "GuestAccountError";
}

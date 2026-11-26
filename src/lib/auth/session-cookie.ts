// Cookie name and options for the staff session. Secure is on in production only.
export const SESSION_COOKIE_NAME = "op_session";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

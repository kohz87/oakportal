// What the log gets about a failed code exchange or id_token check: the error's class and its code, never its text. The exception is the
// exchange's own message, which is fixed (the status and Microsoft's error code). jose's messages are not passed on.
export function describeFailure(err: unknown): { errorClass: string; errorCode?: string; detail?: string } {
  if (!(err instanceof Error)) return { errorClass: "unknown" };
  const code = (err as { code?: unknown }).code;
  return {
    errorClass: err.constructor.name,
    ...(typeof code === "string" ? { errorCode: code } : {}),
    ...(err.message.startsWith("Microsoft refused the code") ? { detail: err.message } : {}),
  };
}

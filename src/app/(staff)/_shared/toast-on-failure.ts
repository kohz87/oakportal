// Runs a form action and, when its result carries a failure message, passes that message to toast. The result is returned as is.
export async function toastOnFailure<S, R extends S>(
  action: (previous: S, formData: FormData) => Promise<R>,
  failureText: (result: R) => string | null,
  toast: (message: string) => void,
  previous: S,
  formData: FormData,
): Promise<R> {
  const result = await action(previous, formData);
  const text = failureText(result);
  if (text) toast(text);
  return result;
}

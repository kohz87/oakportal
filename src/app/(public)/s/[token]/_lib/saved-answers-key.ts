// The sessionStorage key under which one signing link keeps its typed answers after a failed attempt.
export function savedAnswersKey(token: string): string {
  return "oak-sign-answers:" + token;
}

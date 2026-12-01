// An email may wrap only after the "@" (a break that is easy to read), never in the middle of a word.
export function emailParts(email: string) {
  const at = email.indexOf("@");
  if (at < 0) return email;
  return (
    <>
      {email.slice(0, at + 1)}
      <wbr />
      {email.slice(at + 1)}
    </>
  );
}

import { Fragment } from "react";

// An email that does not fit may wrap after the "@" or before a dot, never in the middle of a word. <wbr> adds no character, so a
// copied address stays as it is. Each part is its own span (not wrapped inside: a browser also breaks after a hyphen). One element around the parts, so a cell laid out as a column does not put each on its own line.
export function breakableEmail(email: string) {
  return (
    <span className="breakable-email">
      {email.split(/(?<=@)|(?=\.)/).map((part, index) => (
        <Fragment key={index}>
          {index > 0 ? <wbr /> : null}
          <span>{part}</span>
        </Fragment>
      ))}
    </span>
  );
}

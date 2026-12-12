import type { SigningSummary } from "../_lib/signing-summary";

// The heading and the groups of the signers still to sign (or declined), shown in the signature progress layer.
export function SigningList({ signing }: { signing: SigningSummary }) {
  return (
    <>
      <p className="esg-layer-h">{signing.heading}</p>
      {signing.groups.map((group, index) => (
        <div key={index}>
          {group.label ? (
            <p className="esg-muted-small">{group.label}</p>
          ) : null}
          <ul className="esg-bare-list">
            {group.names.map((name, nameIndex) => (
              <li key={nameIndex}>{name}</li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

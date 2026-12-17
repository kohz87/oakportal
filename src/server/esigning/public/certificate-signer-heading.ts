// A signer's line on the certificate: "name (role) · kind". A role that only repeats the kind ("Signer · signer") is left out.
export function certificateSignerHeading(name: string, role: string | null, type: string): string {
  const kind = type.toLowerCase();
  const plain = (value: string) => value.replace(/[⁨⁩]/g, "").trim().toLowerCase();
  const shownRole = role && plain(role) !== kind ? " (" + role + ")" : "";
  // A CC person with no name is named "CC": "CC · cc" would say it twice.
  return !shownRole && plain(name) === kind ? name : name + shownRole + " · " + kind;
}

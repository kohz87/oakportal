// A signer's line on the certificate: "name (role) · kind". A role that only repeats the kind ("Signer · signer") is left out.
export function certificateSignerHeading(name: string, role: string | null, type: string): string {
  const kind = type.toLowerCase();
  const repeats = role?.replace(/[⁨⁩]/g, "").trim().toLowerCase() === kind;
  return name + (role && !repeats ? " (" + role + ")" : "") + " · " + kind;
}

import Link from "next/link";

// Vault files wait for review in the Document vault, not here: this says how many, and opens them there. Nothing shows when there are none.
export function VaultReviewLink({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <p className="foot-note">
      {count === 1 ? "1 vault file is" : count + " vault files are"} waiting for review in the Document vault.{" "}
      <Link href="/documents/vault?status=review">{count === 1 ? "Review 1 vault file" : "Review " + count + " vault files"}</Link>
    </p>
  );
}

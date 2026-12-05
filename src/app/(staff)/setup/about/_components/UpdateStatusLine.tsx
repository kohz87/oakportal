import { Pill, type PillTone } from "@/components/ui";
import type { UpdateCheck } from "@/lib/version/update-check-types";

const TONES: Record<UpdateCheck["status"], PillTone> = {
  up_to_date: "green",
  update_available: "amber",
  ahead: "blue",
  no_releases: "grey",
  unavailable: "red",
  unknown_version: "grey",
  off: "grey",
};

// The one-line answer: green when up to date, amber with a "What's new" link when a newer release exists.
export function UpdateStatusLine({ check, canCheck }: { check: UpdateCheck | null; canCheck: boolean }) {
  if (!check) return <p className="mut about-status">Not checked yet.{canCheck ? " Press Check now to look for a newer version." : ""}</p>;
  return (
    <p className="about-status" role="status">
      <Pill tone={TONES[check.status]}>{check.message}</Pill>
      {check.status === "update_available" && check.latest ? (
        <a href={check.latest.url} target="_blank" rel="noopener noreferrer">
          {"What's new"}
        </a>
      ) : null}
    </p>
  );
}

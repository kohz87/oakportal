import { AUTO_HIDE_SECONDS } from "./create-auto-hide";

// What a screen reader hears when ID numbers are shown or hidden; plural when more than one number is involved.
export function revealAnnouncement(what: "shown" | "hidden", count: number): string {
  const many = count > 1;
  if (what === "hidden") return many ? "ID numbers hidden." : "ID number hidden.";
  return (many ? "ID numbers shown. They hide" : "ID number shown. It hides") + " again in " + AUTO_HIDE_SECONDS + " seconds.";
}

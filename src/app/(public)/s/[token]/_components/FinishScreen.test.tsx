import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { SignerFinish } from "@/server/esigning/public/load-signer-finish";
import { FinishScreen } from "./FinishScreen";

const files = [
  { artifactId: "art-1", name: "Made-up contract.pdf", byteSize: 10 },
  { artifactId: "art-2", name: "Made-up annex.pdf", byteSize: 12 },
];
const base: SignerFinish = {
  signedAt: new Date("2026-12-12T03:00:00Z"),
  othersLeft: 1,
  completedAt: null,
  phase: "waiting",
  files: [],
};

function html(finish: Partial<SignerFinish>, copyByEmail = false): string {
  return renderToStaticMarkup(
    <FinishScreen token="made-up-token" finish={{ ...base, ...finish }} certificateId="CERT-MADE-UP" senderName="Made Up Sender" copyByEmail={copyByEmail} />,
  );
}

describe("FinishScreen", () => {
  it("says You have signed and gives the three steps with the time", () => {
    const page = html({});
    expect(page).toContain("You have signed");
    expect(page).toContain("Signed by you");
    expect(page).toContain("11:00");
    expect(page).toContain("Completed");
    expect(page).toContain("Not yet");
  });

  it("counts others without naming them", () => {
    expect(html({ othersLeft: 1 })).toContain("1 other person still to sign");
    expect(html({ othersLeft: 0 })).toContain("Everyone has signed");
    expect(html({ othersLeft: 2 })).not.toMatch(/Wei|Lim|Tan/);
  });

  it("shows no file links unless the files are ready", () => {
    expect(html({ phase: "preparing", files })).not.toContain("/files/");
    expect(html({ phase: "failed", files })).not.toContain("/files/");
    expect(html({ phase: "unavailable", files })).not.toContain("/files/");
  });

  it("gives one button per file, and Download all only for two or more", () => {
    const two = html({ phase: "ready", files, completedAt: new Date("2026-12-12T04:00:00Z") });
    expect(two).toContain('href="/s/made-up-token/files/art-1"');
    expect(two).toContain('href="/s/made-up-token/files/art-2"');
    expect(two).toContain("Download all");
    expect(two).toContain('href="/s/made-up-token/files"');
    const one = html({ phase: "ready", files: [files[0]!], completedAt: new Date("2026-12-12T04:00:00Z") });
    expect(one).toContain("Made-up contract.pdf");
    expect(one).not.toContain("Download all");
  });

  it("shows each file under its shown name, and the certificate once complete", () => {
    const page = html({ phase: "ready", files, completedAt: new Date("2026-12-12T04:00:00Z") });
    expect(page).toContain("Made-up annex.pdf");
    expect(page).toContain('href="/verify/CERT-MADE-UP"');
    expect(html({ phase: "waiting", completedAt: null })).not.toContain("/verify/");
  });

  it("says what happens next, and promises an email only when planned", () => {
    expect(html({ phase: "waiting" })).toContain("To get a copy once everyone has signed");
    expect(html({ phase: "waiting" }, true)).toContain("We will email you a copy when everyone has signed.");
  });

  it("leaves the download to the server's header, so a lapsed code session opens the page instead of saving it", () => {
    expect(html({ phase: "ready", files, completedAt: new Date("2026-12-12T04:00:00Z") })).not.toContain("download=");
  });
});

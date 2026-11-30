import { rootCertificates } from "node:tls";
import { describe, expect, it, vi } from "vitest";
import { buildScoreTlsOptions } from "./build-score-tls-options";

const PEM = "-----BEGIN CERTIFICATE-----\nMADEUP\n-----END CERTIFICATE-----\n";
const env = { SCORE_TRIGGER_ORIGINS: "https://10.9.8.7:8741,https://score.example.test:8741", SCORE_CA_FILE: "/made/up/ca.crt" };

describe("buildScoreTlsOptions", () => {
  it("adds the extra CA to the normal roots for a listed origin, with verification on", () => {
    const load = vi.fn(() => PEM);
    const options = buildScoreTlsOptions(new URL("https://10.9.8.7:8741/hooks/a"), env, load);
    expect(load).toHaveBeenCalledWith("/made/up/ca.crt");
    expect(options.ca).toEqual([...rootCertificates, PEM]);
    expect(options.rejectUnauthorized).toBe(true);
    expect(options.servername).toBeUndefined(); // an IP: Node matches the certificate's IP SAN
  });

  it("sets the server name to the host when it is a name", () => {
    expect(buildScoreTlsOptions(new URL("https://score.example.test:8741/x"), env, () => PEM).servername).toBe("score.example.test");
  });

  it("adds nothing for an unlisted origin, another port, or when no CA file is set", () => {
    const load = vi.fn(() => PEM);
    expect(buildScoreTlsOptions(new URL("https://other.example.test/x"), env, load).ca).toBeUndefined();
    expect(buildScoreTlsOptions(new URL("https://10.9.8.7:9999/x"), env, load).ca).toBeUndefined();
    expect(buildScoreTlsOptions(new URL("https://10.9.8.7:8741/x"), { SCORE_TRIGGER_ORIGINS: env.SCORE_TRIGGER_ORIGINS }, load).ca).toBeUndefined();
    expect(load).not.toHaveBeenCalled();
  });
});

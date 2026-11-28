import { describe, expect, it } from "vitest";
import { checkNricFin } from "./check-nric-fin";

describe("checkNricFin", () => {
  it("accepts valid numbers and names their type", () => {
    expect(checkNricFin("S1234567D")).toBe("NRIC");
    expect(checkNricFin("s 1234567-d")).toBe("NRIC");
    expect(checkNricFin("F1234567N")).toBe("FIN");
    expect(checkNricFin("G1234567X")).toBe("FIN");
    expect(checkNricFin("M1234567X")).toBe("FIN");
    expect(checkNricFin("T1234567J")).toBe("NRIC");
  });
  it("accepts any M-series check letter (the M table is unconfirmed)", () => {
    expect(checkNricFin("M1234567A")).toBe("FIN");
    expect(checkNricFin("M123456A")).toBeNull();
  });
  it("refuses a wrong check letter and anything that is not NRIC-shaped", () => {
    expect(checkNricFin("S1234567A")).toBeNull();
    expect(checkNricFin("G12345678")).toBeNull();
    expect(checkNricFin("E1234567K")).toBeNull();
    expect(checkNricFin("")).toBeNull();
  });
});

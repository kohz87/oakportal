import { describe, expect, it } from "vitest";
import { MAX_VAULT_FILE_BYTES } from "@/server/vault/vault-constants";
import { toPickedFile } from "./add-picked-file";
import { uploadProgress } from "./upload-progress";

describe("toPickedFile", () => {
  it("queues a normal file and fails one over 25 MB before sending", () => {
    const small = toPickedFile(new File(["abc"], "Receipt.png", { type: "image/png" }), "k1");
    expect(small).toMatchObject({ status: "waiting", error: null, name: "Receipt.png" });
    const big = new File([new Uint8Array(0)], "Huge.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: MAX_VAULT_FILE_BYTES + 1 });
    expect(toPickedFile(big, "k2")).toMatchObject({ status: "failed", error: "Larger than 25 MB, so it was not sent." });
  });
});

describe("uploadProgress", () => {
  it("fills the bar as a file moves from waiting to filed", () => {
    expect([uploadProgress("waiting"), uploadProgress("uploading"), uploadProgress("done"), uploadProgress("failed")]).toEqual([0, 50, 100, 0]);
  });
});

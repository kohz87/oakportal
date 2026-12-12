import { describe, expect, it } from "vitest";
import { clearPendingUpload } from "./clear-pending-upload";
import { exchangePendingUpload, PENDING_UPLOAD_MAX_AGE_MS } from "./pending-upload";

const pdf = () => new File([new Uint8Array([37, 80, 68, 70])], "Share transfer.pdf", { type: "application/pdf" });

describe("pending upload", () => {
  it("hands a dropped file over once", () => {
    const files = [pdf(), pdf()];
    exchangePendingUpload(files, 1000);
    expect(exchangePendingUpload(null, 2000)).toEqual(files);
    expect(exchangePendingUpload(null, 2500)).toBeNull();
  });

  it("ignores a file older than 30 seconds and drops it", () => {
    exchangePendingUpload([pdf()], 1000);
    expect(exchangePendingUpload(null, 1000 + PENDING_UPLOAD_MAX_AGE_MS + 1)).toBeNull();
    expect(exchangePendingUpload(null, 1000 + 10)).toBeNull();
  });

  it("is forgotten when cleared, as on sign-out or a workspace switch", () => {
    exchangePendingUpload([pdf()], 1000);
    clearPendingUpload();
    expect(exchangePendingUpload(null, 1001)).toBeNull();
  });

  it("holds only the latest drop", () => {
    const first = [pdf()];
    const second = [pdf()];
    exchangePendingUpload(first, 1000);
    exchangePendingUpload(second, 1001);
    expect(exchangePendingUpload(null, 1002)).toBe(second);
  });

  it("holds nothing for an empty list", () => {
    exchangePendingUpload([], 1000);
    expect(exchangePendingUpload(null, 1001)).toBeNull();
  });
});

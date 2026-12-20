import { describe, expect, it } from "vitest";
import { readPreviewView } from "./read-preview-view";

describe("readPreviewView", () => {
  it("is the computer view when no size is asked for", () => {
    expect(readPreviewView(undefined)).toBe("computer");
  });
  it("is the phone view for phone", () => {
    expect(readPreviewView("phone")).toBe("phone");
    expect(readPreviewView(["phone"])).toBe("phone");
  });
  it("is the computer view for anything else", () => {
    expect(readPreviewView("x")).toBe("computer");
    expect(readPreviewView("Phone")).toBe("computer");
    expect(readPreviewView([])).toBe("computer");
  });
});

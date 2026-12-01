import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "@/components/ui/ToastContext";

const archive = vi.hoisted(() => vi.fn());
const captured = vi.hoisted(() => ({ props: null as null | { action: (state: null, data: FormData) => Promise<{ ok: boolean }>; title: string; fields: Record<string, string>; children: unknown } }));

// The server action reaches the database when imported; the confirm button is swapped for one that hands over its props, so the
// test can use the action the way the dialog's Confirm button does (ConfirmActionButton's own tests cover that nothing runs before).
vi.mock("../actions/archive-pipeline-action", () => ({ archivePipelineAction: archive }));
vi.mock("../../_shared/ConfirmActionButton", () => ({
  ConfirmActionButton: (props: NonNullable<typeof captured.props>) => {
    captured.props = props;
    return null;
  },
}));

import { ArchivePipelineButton } from "./ArchivePipelineButton";

function draw(toast: (message: string) => void) {
  renderToStaticMarkup(
    <ToastContext.Provider value={{ toast }}>
      <ArchivePipelineButton pipelineId="p1" name="Annual filing" inMenu />
    </ToastContext.Provider>,
  );
  return captured.props!;
}

describe("ArchivePipelineButton", () => {
  beforeEach(() => {
    archive.mockReset();
    captured.props = null;
  });

  it("archives nothing until the dialog's Confirm runs the action", () => {
    draw(vi.fn());
    expect(archive).not.toHaveBeenCalled();
    expect(captured.props?.title).toBe('Archive "Annual filing"?');
    expect(captured.props?.fields).toEqual({ pipelineId: "p1" });
  });

  it("archives and says so once confirmed", async () => {
    archive.mockResolvedValue({ ok: true });
    const toast = vi.fn();
    const props = draw(toast);
    const data = new FormData();
    await expect(props.action(null, data)).resolves.toEqual({ ok: true });
    expect(archive).toHaveBeenCalledWith(null, data);
    expect(toast).toHaveBeenCalledWith("Pipeline archived");
  });

  it("shows no toast when the archive fails", async () => {
    archive.mockResolvedValue({ ok: false, error: "No", fieldErrors: {} });
    const toast = vi.fn();
    await draw(toast).action(null, new FormData());
    expect(toast).not.toHaveBeenCalled();
  });
});

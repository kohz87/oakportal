import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button, ConfirmDialog } from "@/components/ui";
import { findElement } from "../../../../../../../tests/helpers/find-element";
import { previewRemindersAction } from "../actions/preview-reminders-action";
import { SendReminderButton } from "./SendReminderButton";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/preview-reminders-action", () => ({ previewRemindersAction: vi.fn() }));
vi.mock("../actions/remind-signers-action", () => ({ remindSignersAction: vi.fn() }));
vi.mock("../../../../_shared/use-toasted-action", () => ({ useToastedAction: (action: unknown) => action }));

describe("the reminder preview dialog", () => {
  const render = () => {
    hooks.next = 0;
    return SendReminderButton({ envelopeId: "e1" });
  };
  const dialog = () => findElement<{ error: string | null; confirmDisabled: boolean; children: ReactNode }>(render(), ConfirmDialog) as ReactElement<{
    error: string | null;
    confirmDisabled: boolean;
    children: ReactNode;
  }>;
  async function open() {
    findElement<{ onClick: () => void }>(render(), Button)!.props.onClick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  beforeEach(() => {
    hooks.slots.length = 0;
    vi.mocked(previewRemindersAction).mockReset();
  });

  it("lists who will be emailed and who is skipped", async () => {
    vi.mocked(previewRemindersAction).mockResolvedValue({ ok: true, send: ["Mei Ling Tan"], skipped: ["Arun Nair: reminded less than an hour ago"] });
    await open();
    const { props } = dialog();
    const html = renderToStaticMarkup(<>{props.children}</>);
    expect(html).toContain("Will be emailed:");
    expect(html).toContain("Mei Ling Tan");
    expect(html).toContain("Skipped:");
    expect(html).toContain("Arun Nair: reminded less than an hour ago");
    expect(props.confirmDisabled).toBe(false);
  });

  it("shows an error when the call itself fails, and cannot be confirmed", async () => {
    vi.mocked(previewRemindersAction).mockRejectedValue(new Error("offline"));
    await open();
    const { props } = dialog();
    expect(props.error).toContain("The list could not be loaded.");
    expect(props.confirmDisabled).toBe(true);
    expect(renderToStaticMarkup(<>{props.children}</>)).not.toContain("Loading...");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import { SignNowPrompt } from "./SignNowPrompt";

const nav = vi.hoisted(() => ({ replace: vi.fn() }));
const captured = vi.hoisted(() => ({ onOpened: undefined as undefined | (() => void) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: nav.replace, refresh: vi.fn() }) }));
vi.mock("../actions/start-sign-now-action", () => ({ startSignNowAction: vi.fn() }));

const withSaved: SelfSign = { recipientId: "zzRecipientA", signatureBoxes: 2, initialsBoxes: 0, hasSignature: true, hasInitials: false, canUseSaved: true };
const withoutSaved: SelfSign = { ...withSaved, hasSignature: false, canUseSaved: false };

describe("SignNowPrompt", () => {
  it("asks the question", () => {
    const markup = renderToStaticMarkup(<SignNowPrompt envelopeId="zzEnvelope1" selfSign={withSaved} closeHref="/documents/esigning/zzEnvelope1" />);
    expect(markup).toContain("You are a signer. Sign now?");
  });

  it("offers the saved signature, sign now and later when a saved signature exists", () => {
    const markup = renderToStaticMarkup(<SignNowPrompt envelopeId="zzEnvelope1" selfSign={withSaved} closeHref="/documents/esigning/zzEnvelope1" />);
    const labels = [...markup.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]);
    expect(labels).toEqual(["Sign with my saved signature", "Sign now", "Later"]);
    expect(markup.match(/class="[^"]*\bbtn p\b[^"]*"/g)?.length).toBe(1);
    // The hook the phone stylesheet stacks them by.
    expect(markup).toContain("esg-signnow-acts");
  });

  it("offers to save a signature, and sign now, when none is saved", () => {
    const markup = renderToStaticMarkup(<SignNowPrompt envelopeId="zzEnvelope1" selfSign={withoutSaved} closeHref="/documents/esigning/zzEnvelope1" />);
    const labels = [...markup.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]);
    expect(labels).toEqual(["Sign now", "Later"]);
    expect(markup).toContain('href="/profile/signature"');
    expect(markup).toContain("Save a signature");
  });

  it("gives the initials sentence when the envelope has initials boxes", () => {
    const used = { ...withSaved, initialsBoxes: 1, hasInitials: true };
    const drawn = { ...withSaved, initialsBoxes: 1, hasInitials: false };
    expect(renderToStaticMarkup(<SignNowPrompt envelopeId="zzEnvelope1" selfSign={used} closeHref="/x" />)).toContain("Your saved initials will be used too.");
    expect(renderToStaticMarkup(<SignNowPrompt envelopeId="zzEnvelope1" selfSign={drawn} closeHref="/x" />)).toContain("You will draw your initials on the page.");
  });

  it("closes itself and drops the sent marker once the signing tab is open", async () => {
    vi.resetModules();
    vi.doMock("./SignNowButtons", () => ({
      SignNowButtons: (props: { onOpened?: () => void }) => {
        captured.onOpened = props.onOpened;
        return null;
      },
    }));
    const { SignNowPrompt: Prompt } = await import("./SignNowPrompt");
    renderToStaticMarkup(<Prompt envelopeId="zzEnvelope1" selfSign={withSaved} closeHref="/documents/esigning/zzEnvelope1" />);
    expect(captured.onOpened).toBeTypeOf("function");
    captured.onOpened?.();
    expect(nav.replace).toHaveBeenCalledWith("/documents/esigning/zzEnvelope1", { scroll: false });
    vi.doUnmock("./SignNowButtons");
  });
});

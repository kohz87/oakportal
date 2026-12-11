import { describe, expect, it } from "vitest";
import { describePipelineStart } from "./describe-pipeline-start";

const NO_STAGES_SENTENCE = "Starts now: the task only. It has no stages.";
const NOTHING_SENT = "Creating the task sends no email, form or request to anyone, and hands nothing to Score.";
const CALENDAR_NOTE = "If the firm calendar is switched on, a task due within the next 180 days is also put on it.";
const FORM_NOTE = "A form is emailed to the company's primary contact only when someone sends it from its stage.";
const DOCUMENT_NOTE = "A document request is emailed to the company's primary contacts only when someone sends it from its stage. Reminders then go out automatically every 3 days until everything is received, or the request is cancelled or expires.";
const SIGNING_NOTE = "Signing emails go out only once an envelope is sent from E-signing.";
const SCORE_NOTE = "Score receives the task only when someone hands it over from its stage.";

describe("describePipelineStart", () => {
  it("says the task only, with no stages, when there is no pipeline", () => {
    const summary = describePipelineStart(null);
    expect(summary.stages).toEqual([]);
    expect(summary.startsNow).toBe(NO_STAGES_SENTENCE);
    expect(summary.sending).toEqual([NOTHING_SENT, CALENDAR_NOTE]);
  });

  it("lists the stages in order with their type, and says the first one starts", () => {
    const summary = describePipelineStart({
      stages: [
        { name: "Company profile", actionType: "COMPANY_PROFILE" },
        { name: "Client details", actionType: "FORM_REQUEST" },
        { name: "Papers", actionType: "DOCUMENT_REQUEST" },
        { name: "More papers", actionType: "DOCUMENT_REQUEST" },
      ],
    });
    expect(summary.stages[0]).toBe("Company profile");
    expect(summary.stages[1]).toBe("Client details (Form request)");
    expect(summary.stages).toHaveLength(4);
    expect(summary.startsNow).toBe(
      "Starts now: the task with its 4 stages, none of them run yet. First, Company profile: someone chooses the company record and completes the stage.",
    );
  });

  it("states each sending sentence once, for the stage types the pipeline has", () => {
    const summary = describePipelineStart({
      stages: [
        { name: "Client details", actionType: "FORM_REQUEST" },
        { name: "Papers", actionType: "DOCUMENT_REQUEST" },
        { name: "More papers", actionType: "DOCUMENT_REQUEST" },
      ],
    });
    expect(summary.sending).toEqual([NOTHING_SENT, FORM_NOTE, DOCUMENT_NOTE, CALENDAR_NOTE]);
  });

  it("uses the wait-until phrase for a stage that completes on a date", () => {
    const summary = describePipelineStart({ stages: [{ name: "Wait", actionType: "WAIT_UNTIL" }] });
    expect(summary.startsNow).toContain("1 stage,");
    expect(summary.startsNow).toContain("completes on its own");
  });

  it("includes the E-signing and Score sentences for those stage types", () => {
    const summary = describePipelineStart({
      stages: [
        { name: "Sign", actionType: "ESIGNING" },
        { name: "Score", actionType: "AGENT_STEP" },
      ],
    });
    expect(summary.sending).toContain(SIGNING_NOTE);
    expect(summary.sending).toContain(SCORE_NOTE);
  });

  it("never shows a raw stage code", () => {
    const summary = describePipelineStart({
      stages: [
        { name: "Sign", actionType: "ESIGNING" },
        { name: "Request", actionType: "DOCUMENT_REQUEST" },
        { name: "Agent", actionType: "AGENT_STEP" },
      ],
    });
    const text = [...summary.stages, summary.startsNow, ...summary.sending].join(" ");
    expect(text).not.toMatch(/[A-Z]{2,}_[A-Z]/);
  });
});

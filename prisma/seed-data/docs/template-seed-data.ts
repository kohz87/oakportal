import { TEMPLATE_PARTIAL_NAME } from "./partial-names";
import { AGM_NOTICE_DOC } from "./agm-notice-doc";
import { CONFIDENTIALITY_PARTIAL_DOC } from "./confidentiality-partial-doc";
import { DIRECTORS_RESOLUTION_DOC } from "./directors-resolution-doc";
import { ENGAGEMENT_LETTER_DOC } from "./engagement-letter-doc";
import { SIGN_OFF_PARTIAL_DOC } from "./sign-off-partial-doc";
import type { TiptapNode } from "../../../src/lib/templates/tiptap-types";

export type TemplateSeed = {
  name: string;
  description: string;
  category: "LETTER" | "RESOLUTION" | "NOTICE";
  doc: TiptapNode;
};

export type PartialSeed = {
  name: string;
  displayName: string;
  description: string;
  category: "AGREEMENT" | "OTHER";
  doc: TiptapNode;
};

// Made-up templates for the seeded firm. Typed keys (engagement.fee, meeting.*) are asked for in the Generate wizard.
export const TEMPLATE_SEEDS: readonly TemplateSeed[] = [
  { name: "Engagement letter", description: "Confirms the annual corporate secretarial and accounting engagement.", category: "LETTER", doc: ENGAGEMENT_LETTER_DOC },
  { name: "Directors' resolution", description: "Written resolution approving the accounts, with the directors listed and a signing block each.", category: "RESOLUTION", doc: DIRECTORS_RESOLUTION_DOC },
  { name: "Notice of annual general meeting", description: "Calls the AGM and lists the shareholders it is sent to.", category: "NOTICE", doc: AGM_NOTICE_DOC },
];

export const PARTIAL_SEEDS: readonly PartialSeed[] = [
  { name: TEMPLATE_PARTIAL_NAME.confidentiality, displayName: "Confidentiality paragraph", description: "How the firm treats client information.", category: "AGREEMENT", doc: CONFIDENTIALITY_PARTIAL_DOC },
  { name: TEMPLATE_PARTIAL_NAME.signOff, displayName: "Sign-off", description: "Closing lines with the firm name.", category: "OTHER", doc: SIGN_OFF_PARTIAL_DOC },
];

export const PRESET_SEED = { name: "Annual compliance pack", templateNames: ["Directors' resolution", "Notice of annual general meeting"] };

// Typed values the batch asks for (keys the company record does not supply).
export const MASTER_VALUES = {
  "engagement.fee": "S$2,400.00 a year",
  "meeting.venue": "the Oaktree Advisory boardroom, 10 Anson Road",
  "meeting.date": "29 January 2027",
  "meeting.time": "10:30 am",
};

export const GENERATION_UENS: readonly string[] = ["201812345K", "201604421M", "201733306W"];

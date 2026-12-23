import { defaultWording } from "../../esigning/new/_lib/default-wording";
import type { SigningChoices } from "./wizard-types";

// What is chosen for signing until somebody changes it: as a new envelope in e-signing starts.
export const SIGNING_DEFAULTS: SigningChoices = { message: defaultWording({ documents: [], companyName: null }).message, inTurn: false, remindEvery: null };

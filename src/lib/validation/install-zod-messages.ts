import { z } from "zod";
import { plainIssueMessage } from "./plain-issue-message";

// Runs once when imported: every zod issue whose schema has no message of its own is worded in plain English.
z.config({ customError: (issue) => plainIssueMessage(issue) });

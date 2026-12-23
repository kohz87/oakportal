import { countNoun } from "@/lib/labels/count-noun";
import { signerEmailProblems } from "./signer-email-problems";
import type { SignPlan } from "./use-sign-plans";

// loading: not every company is read. sends: the companies whose envelope can go out; waits: those e-signing has to finish. fix: whose email is missing or wrong. mailOff: no email goes out here, so the links are copied. held: the companies the person keeps for e-signing.
export type SendSummary = { loading: boolean; sends: string[]; waits: string[]; fix: { companyId: string; name: string } | null; line: string };

// What pressing Send would do, over all the companies, in one line: how many envelopes go to how many people, and how many are left in e-signing.
export function sendSummary(companyIds: readonly string[], planOf: (companyId: string) => SignPlan | null, { mailOff = false, held = [] }: { mailOff?: boolean; held?: readonly string[] } = {}): SendSummary {
  const plans = companyIds.map((companyId) => ({ companyId, plan: planOf(companyId) }));
  const loading = plans.some(({ plan }) => plan === null);
  const blocked = ({ companyId, plan }: (typeof plans)[number]) => plan !== null && (held.includes(companyId) || plan.problems.length > 0 || plan.signers.length === 0);
  const sends = plans.filter((one) => one.plan !== null && !blocked(one));
  const waits = plans.filter(blocked).map(({ companyId }) => companyId);
  const fix = sends.flatMap(({ companyId, plan }) => {
    const wrong = signerEmailProblems(plan!.signers);
    const first = plan!.signers.find(({ key }) => wrong[key]);
    return first ? [{ companyId, name: first.name }] : [];
  })[0] ?? null;
  const people = new Set(sends.flatMap(({ plan }) => plan!.signers.map(({ email }) => email.trim().toLowerCase())));
  const went = sends.length === 0 ? "" : countNoun(sends.length, "envelope") + (sends.length === 1 ? " goes" : " go") + " to " + (people.size === 1 ? "1 person" : people.size + " people") + (mailOff ? ". Email is not set up, so you copy their links." : " by email.");
  const stays = waits.length === 0 ? "" : countNoun(waits.length, "envelope") + (waits.length === 1 ? " waits" : " wait") + " in e-signing for you to finish.";
  return { loading, sends: sends.map(({ companyId }) => companyId), waits, fix, line: [went, stays].filter(Boolean).join(" ") };
}

import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { FORM_STEP_GLOBAL_IP_RATE_RULE, FORM_STEP_IP_RATE_RULE, FORM_STEP_RATE_RULE } from "./form-step-rate-rules";

// Says whether this page step is within the address, address-wide and form limits, and records it only when it is. Its
// keys are its own (form:step:...), so steps never use up the save or submit limits. Runs before the body is read.
export async function checkFormStepRate(ip: string | undefined, publicId: string): Promise<boolean> {
  const scope = hashFormToken(publicId);
  const keys = [
    ...(ip
      ? [
          { key: "form:step:ip:" + ip + ":" + scope, ...FORM_STEP_IP_RATE_RULE },
          { key: "form:step:ip:" + ip, ...FORM_STEP_GLOBAL_IP_RATE_RULE },
        ]
      : []),
    { key: "form:step:all:" + scope, ...FORM_STEP_RATE_RULE },
  ];
  const result = await checkRateLimit(keys);
  if (!result.ok) return false;
  for (const { key } of keys) await recordAttempt(key);
  return true;
}

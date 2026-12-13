import { AuthNotice } from "@/components/auth/AuthNotice";

const RESULTS: Record<string, { tone: "ok" | "bad"; title: string; text: string }> = {
  match: { tone: "ok", title: "This file matches the signed copy", text: "It is a copy issued for this envelope." },
  nomatch: { tone: "bad", title: "This file does not match", text: "It is not the latest signed PDF of a document in this envelope, with or without its certificate." },
  invalid: { tone: "bad", title: "Upload a PDF", text: "Only PDF files can be checked here." },
  none: { tone: "bad", title: "Check could not be run", text: "Try again from the certificate page." },
};

export function CheckResultNotice({ check }: { check: string | null }) {
  const result = check ? RESULTS[check] : undefined;
  if (!result) return null;
  return <AuthNotice tone={result.tone} title={result.title} text={result.text} />;
}

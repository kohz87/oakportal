"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";
import { TextInput } from "@/components/ui/TextInput";

export function VerifyForm({ defaultId, children }: { defaultId: string; children: ReactNode }) {
  const router = useRouter();
  const [value, setValue] = useState(defaultId);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = value.trim();
    if (id) router.push("/verify/" + encodeURIComponent(id));
  }

  return (
    <AuthCard title="Check a signing certificate" subtitle="Enter the ID printed at the bottom of the certificate">
      <form onSubmit={onSubmit} className="auth-f">
        <div className="field">
          <label htmlFor="certificate-id">Certificate ID</label>
          <div className="acts">
            <TextInput
              id="certificate-id"
              name="certificateId"
              className="mono"
              autoComplete="off"
              spellCheck={false}
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
            <Button type="submit" variant="primary">
              Check
            </Button>
          </div>
        </div>
      </form>
      {children}
    </AuthCard>
  );
}

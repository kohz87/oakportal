"use client";

import { useState } from "react";
import { Button, Dialog, TextArea } from "@/components/ui";
import { useOnline } from "./use-online";

// Declining stops the whole envelope, so the signer says why, in 3 to 500 characters. It is the same request the old decline
// panel made, to the same route, with the same field name.
export function DeclineDialog({ token, onClose, onSubmitting }: { token: string; onClose(): void; onSubmitting(): void }) {
  const [reason, setReason] = useState("");
  const online = useOnline();
  const ready = reason.trim().length >= 3 && online;
  return (
    <Dialog open onClose={onClose} label="Decline to sign">
      <h2>Decline to sign</h2>
      <p id="decline-effect" className="foot-note">
        Declining stops the whole envelope for everyone. No one else can sign it. The sender and the firm&apos;s staff will see your name
        and your reason.
      </p>
      <form method="post" className="sgn-form" action={"/s/" + encodeURIComponent(token) + "/decline"} onSubmit={() => onSubmitting()}>
        <label htmlFor="reason">Why?</label>
        <TextArea
          id="reason"
          name="reason"
          aria-describedby="decline-effect"
          required
          minLength={3}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <p className="foot-note">3 to 500 characters</p>
        {online ? null : (
          <p className="form-error" role="alert">
            No connection. Try again when you are back online.
          </p>
        )}
        <div className="acts">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="danger" disabled={!ready}>
            Decline to sign
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

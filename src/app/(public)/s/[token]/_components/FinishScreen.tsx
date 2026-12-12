import { Icon } from "@/components/ui/Icon";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { formatDateTime } from "@/lib/time/format-date-time";
import type { SignerFinish } from "@/server/esigning/public/load-signer-finish";
import { finishText } from "../_lib/finish-text";

export interface FinishScreenProps {
  token: string;
  finish: SignerFinish;
  certificateId: string;
  senderName: string | null;
  copyByEmail: boolean;
}

// The page after signing: what happened, when, and what is still to come. Files appear only once they are ready, and each
// one is a link the server checks for this signer. Names of other signers are never shown.
// The links carry no download attribute: the server's own header makes a file a download, and a lapsed code session then
// opens the page instead of saving it as the file.
export function FinishScreen({ token, finish, certificateId, senderName, copyByEmail }: FinishScreenProps) {
  const text = finishText({ phase: finish.phase, othersLeft: finish.othersLeft, copyByEmail, senderName });
  const base = "/s/" + encodeURIComponent(token) + "/files";
  const everyoneDone = finish.othersLeft === 0;
  const completed = finish.completedAt !== null;
  return (
    <section className="card sgn-finish">
      <h2>You have signed</h2>
      <ol className="sgn-timeline">
        <li className="sgn-step done">
          <Icon name="check" size={16} />
          <span className="sgn-step-text">Signed by you</span>
          <time dateTime={finish.signedAt.toISOString()}>{formatDateTime(finish.signedAt)}</time>
          <span className="sr-only">Done</span>
        </li>
        <li className={everyoneDone ? "sgn-step done" : "sgn-step"}>
          {everyoneDone ? <Icon name="check" size={16} /> : null}
          <span className="sgn-step-text">{text.others}</span>
          {everyoneDone ? <span className="sr-only">Done</span> : null}
        </li>
        <li className={completed ? "sgn-step done" : "sgn-step"}>
          {completed ? <Icon name="check" size={16} /> : null}
          <span className="sgn-step-text">Completed</span>
          {completed && finish.completedAt ? (
            <time dateTime={finish.completedAt.toISOString()}>{formatDateTime(finish.completedAt)}</time>
          ) : (
            <span className="foot-note">Not yet</span>
          )}
          {completed ? <span className="sr-only">Done</span> : null}
        </li>
      </ol>
      <h3>What happens next</h3>
      <p className="auth-sub">{text.next}</p>
      {finish.phase === "ready" && finish.files.length > 0 ? (
        <ul className="sgn-files">
          {finish.files.map((file) => (
            <li key={file.artifactId}>
              <a className={buttonClasses({ variant: finish.files.length === 1 ? "primary" : "default" })} href={base + "/" + encodeURIComponent(file.artifactId)}>
                <Icon name="download" size={16} />
                {file.name}
              </a>
            </li>
          ))}
          {finish.files.length > 1 ? (
            <li>
              <a className={buttonClasses({ variant: "primary" })} href={base}>
                <Icon name="download" size={16} />
                Download all
              </a>
            </li>
          ) : null}
        </ul>
      ) : null}
      {completed ? (
        <p>
          <a href={"/verify/" + encodeURIComponent(certificateId)}>Check the certificate</a>
        </p>
      ) : null}
    </section>
  );
}

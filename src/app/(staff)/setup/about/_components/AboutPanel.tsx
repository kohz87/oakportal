import type { BuildInfo } from "@/lib/version/build-info";
import type { UpdateCheck } from "@/lib/version/update-check-types";
import { formatDateTime } from "@/lib/time/format-date-time";
import { CheckNowButton } from "./CheckNowButton";
import { HowToUpdate } from "./HowToUpdate";
import { UpdateStatusLine } from "./UpdateStatusLine";

export interface AboutPanelProps {
  build: BuildInfo;
  repo: string | null;
  check: UpdateCheck | null;
  canCheck: boolean;
}

// The version this install was built from, whether a newer release exists, and how to update. The commit and time are
// those of the build, not of the folder's current state.
export function AboutPanel({ build, repo, check, canCheck }: AboutPanelProps) {
  const off = check?.status === "off" || check?.status === "unknown_version";
  return (
    <section className="card about">
      <h2 className="about-ver">Oakportal {build.version}</h2>
      <p className="mut about-build">
        {build.commit && build.commitShort ? (
          repo ? (
            <a href={"https://github.com/" + repo + "/commit/" + build.commit} target="_blank" rel="noopener noreferrer">
              {build.commitShort}
            </a>
          ) : (
            <span>{build.commitShort}</span>
          )
        ) : null}
        {build.builtAt ? <span>Built {formatDateTime(new Date(build.builtAt))}</span> : null}
      </p>
      <UpdateStatusLine check={check} canCheck={canCheck} />
      {check && !off ? <p className="mut">Last checked {formatDateTime(new Date(check.checkedAt))}</p> : null}
      {canCheck && !off ? (
        <div className="acts">
          <CheckNowButton />
        </div>
      ) : null}
      <HowToUpdate />
    </section>
  );
}

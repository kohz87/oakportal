import { formatDate } from "@/lib/time/format";
import { stageTypeLabel } from "../../_lib/stage-type-labels";

export interface HistoryVersion {
  id: string;
  version: number;
  publishedAt: Date | null;
  stages: { id: string; name: string; position: number; actionType: string }[];
}

export interface VersionHistoryProps {
  versions: HistoryVersion[];
}

// Published versions, newest first. Read only; the newest one is open.
export function VersionHistory({ versions }: VersionHistoryProps) {
  if (versions.length === 0) {
    return <p className="mut">Not published yet.</p>;
  }
  return (
    <div className="list">
      {versions.map((version, index) => (
        <details key={version.id} open={index === 0} className="stack">
          <summary className="ver-sum">
            Version {version.version}
            {version.publishedAt ? " · published " + formatDate(version.publishedAt) : ""}
          </summary>
          {version.stages.map((stage) => (
            <div key={stage.id} className="li">
              <span className="a">
                <b>
                  {stage.position}. {stage.name}
                </b>
                <span>{stageTypeLabel(stage.actionType)}</span>
              </span>
            </div>
          ))}
        </details>
      ))}
    </div>
  );
}

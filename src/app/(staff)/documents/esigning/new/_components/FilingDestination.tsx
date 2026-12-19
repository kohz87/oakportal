import { Fragment } from "react";
import { Icon } from "@/components/ui";
import type { FilingDestinationInfo } from "../_lib/filing-destination";

export interface FilingDestinationProps {
  info: FilingDestinationInfo;
}

// Where the signed copies are filed: an inset box with a folder icon, the company and the folder path as crumbs. A company without a linked folder is said so.
export function FilingDestination({ info }: FilingDestinationProps) {
  return (
    <div className="esg-inset">
      <p className="esg-info">
        <Icon name="folder" size={16} />
        Filing destination
      </p>
      <p>
        {info.company ?? "No company"}
      </p>
      <p className="esg-crumbs">
        {info.crumbs.map((crumb, index) => (
          <Fragment key={index}>
            {index > 0 ? <span aria-hidden="true">›</span> : null}
            <span>{crumb}</span>
          </Fragment>
        ))}
      </p>
      {!info.linked && info.company ? <p className="foot-note">This company has no linked SharePoint folder.</p> : null}
    </div>
  );
}

import { Fragment, type ReactNode } from "react";

export type KeyValuePair = readonly [label: ReactNode, value: ReactNode];

export interface KeyValueProps {
  pairs: readonly KeyValuePair[];
}

export function KeyValue({ pairs }: KeyValueProps) {
  return (
    <dl className="kv">
      {pairs.map(([label, value], index) => (
        <Fragment key={index}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

import Link from "next/link";
import type { BoardPipelineOption } from "../_lib/pick-board-pipeline";

export interface TaskBoardPipelinePickerProps {
  options: BoardPipelineOption[];
  selected: string | null;
  /** The board link for a pipeline name. */
  hrefFor: (name: string) => string;
}

// One chip per pipeline: the board shows one pipeline at a time so every column is a real stage of it.
export function TaskBoardPipelinePicker({ options, selected, hrefFor }: TaskBoardPipelinePickerProps) {
  if (options.length === 0) return null;
  return (
    <div className="chips board-pipelines" role="group" aria-label="Pipeline">
      {options.map((option) => (
        <Link key={option.name} href={hrefFor(option.name)} className={option.name === selected ? "chip on" : "chip"} aria-current={option.name === selected ? "true" : undefined}>
          {option.name} ({option.open})
        </Link>
      ))}
    </div>
  );
}

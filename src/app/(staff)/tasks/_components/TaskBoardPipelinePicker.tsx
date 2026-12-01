import Link from "next/link";
import type { BoardPipelineOption } from "../_lib/pick-board-pipeline";

export interface TaskBoardPipelinePickerProps {
  options: BoardPipelineOption[];
  /** The id of the pipeline the board shows. */
  selected: string | null;
  /** The board link for a pipeline id. */
  hrefFor: (pipelineId: string) => string;
}

// One chip per pipeline (keyed and linked by id, so two pipelines with one name stay apart): the board shows one pipeline
// at a time so every column is a real stage of it.
export function TaskBoardPipelinePicker({ options, selected, hrefFor }: TaskBoardPipelinePickerProps) {
  if (options.length === 0) return null;
  return (
    <div className="chips board-pipelines" role="group" aria-label="Pipeline">
      {options.map((option) => (
        <Link key={option.id} href={hrefFor(option.id)} className={option.id === selected ? "chip on" : "chip"} aria-current={option.id === selected ? "true" : undefined}>
          {option.name} ({option.open} open)
        </Link>
      ))}
    </div>
  );
}

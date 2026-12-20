import { Pill } from "@/components/ui/Pill";

// A response's tags as pills: the first few, then how many more there are. Nothing shows for a response with no tags.
export function TagPills({ tags, max = 3 }: { tags: readonly string[]; max?: number }) {
  if (tags.length === 0) return null;
  const shown = tags.slice(0, max);
  const more = tags.length - shown.length;
  return (
    <span className="tag-pills">
      {shown.map((tag) => (
        <Pill key={tag} tone="grey">
          {tag}
        </Pill>
      ))}
      {more > 0 ? <span className="mut">+{more}</span> : null}
    </span>
  );
}

import { EmptyState } from "@/components/ui";

// Shown in place of a view when its data cannot be loaded, such as a date range that is too long.
export function ViewError({ message }: { message: string }) {
  return <EmptyState title="This view cannot load" description={message} icon="alert" />;
}

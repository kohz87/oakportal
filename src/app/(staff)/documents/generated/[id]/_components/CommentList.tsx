import { EmptyState, Pill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import { ResolveCommentForm } from "./ResolveCommentForm";

export interface CommentView {
  id: string;
  content: string;
  status: string;
  authorName: string;
  createdAt: Date;
  resolvedAt: Date | null;
}

export function CommentList({ documentId, comments }: { documentId: string; comments: CommentView[] }) {
  if (comments.length === 0) {
    return <EmptyState title="No comments yet" description="Comments stay with the document until they are resolved." />;
  }
  return (
    <div className="list">
      {comments.map((comment) => {
        const resolved = comment.status === "RESOLVED";
        return (
          <div key={comment.id} className="li">
            <span className="a">
              <b>{comment.authorName || "Someone"}</b>
              <span>{formatDateTime(comment.createdAt)}</span>
              <p>{comment.content}</p>
            </span>
            <span className="acts">
              <Pill tone={resolved ? "green" : "blue"}>{resolved ? "Resolved" : "Open"}</Pill>
              <ResolveCommentForm documentId={documentId} commentId={comment.id} resolved={resolved} />
            </span>
          </div>
        );
      })}
    </div>
  );
}


import { format } from "date-fns";
import type { Post } from "@/stores/timelineStore";
import { cn } from "@/lib/utils";

interface PostCardProps {
  post: Pick<Post, "content" | "createdAt" | "isDecisionPoint" | "decisionOptions" | "reactions" | "comments">;
  /** Ink of the timeline the post belongs to; the selected post sits on it. */
  ink?: string;
  selected?: boolean;
}

/** A post is the user's own words, so it is set in the serif. */
export default function PostCard({ post, ink, selected }: PostCardProps) {
  const reactions = post.reactions?.length ?? 0;
  const comments = post.comments?.length ?? 0;
  const meta = [
    reactions > 0 && `${reactions} ${reactions === 1 ? "reaction" : "reactions"}`,
    comments > 0 && `${comments} ${comments === 1 ? "comment" : "comments"}`,
  ].filter(Boolean);

  return (
    <article
      className="flex flex-col gap-3 rounded-[3px] bg-print px-6 py-5"
      style={selected && ink ? { boxShadow: `-4px 4px 0 ${ink}` } : undefined}
    >
      <div className="flex justify-between gap-4 text-[13px] text-graphite tabular-nums">
        <span>{post.isDecisionPoint ? "Decision" : format(new Date(post.createdAt), "d MMM yyyy")}</span>
        {meta.length > 0 && <span>{meta.join(", ")}</span>}
      </div>
      <p className={cn("font-serif leading-[1.65]", post.isDecisionPoint ? "text-[22px] leading-[1.5]" : "text-lg")}>
        {post.content}
      </p>
      {post.isDecisionPoint && post.decisionOptions && post.decisionOptions.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {post.decisionOptions.map((option, i) => (
            <li
              key={option}
              className="rounded-[3px] border-2 px-4 py-3.5 text-[15px] font-semibold"
              style={{ borderColor: i % 2 === 0 ? "hsl(var(--plate-red))" : "hsl(var(--plate-cyan))" }}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

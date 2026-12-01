import { useId, useState, type FormEvent } from "react";
import { format } from "date-fns";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Post, Timeline } from "@/stores/timelineStore";
import { useUserStore } from "@/stores/userStore";
import { formatProbability, inkFor } from "@/lib/inks";
import { cn } from "@/lib/utils";

interface PostCardProps {
  post: Post;
  /** Ink of the timeline the post belongs to; the selected post sits on it. */
  ink?: string;
  selected?: boolean;
  /** Timelines this decision already split into. */
  splitInto?: Timeline[];
  onOpenTimeline?: (id: string) => void;
}

const optionInk = (i: number) => (i % 2 === 0 ? "hsl(var(--plate-red))" : "hsl(var(--plate-cyan))");

/** A post is the user's own words, so it is set in the serif. */
export default function PostCard({ post, ink, selected, splitInto = [], onOpenTimeline }: PostCardProps) {
  const queryClient = useQueryClient();
  const userId = useUserStore((s) => s.user?.id);
  const id = useId();
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState("");

  const reactions = post.reactions ?? [];
  const comments = post.comments ?? [];
  const liked = reactions.some((r) => r.type === "like" && r.userId === userId);
  const likeCount = reactions.filter((r) => r.type === "like").length;
  const refreshPosts = () => queryClient.invalidateQueries({ queryKey: ["posts", post.timelineId] });

  const toggleLike = useMutation({
    mutationFn: () => api.post(`/posts/${post.id}/react`, { type: "like" }),
    onSuccess: refreshPosts,
    onError: () => toast.error("Couldn't update the like. Try again."),
  });

  const addComment = useMutation({
    mutationFn: () => api.post(`/posts/${post.id}/comment`, { content: comment.trim() }),
    onSuccess: () => {
      setComment("");
      refreshPosts();
    },
    onError: () => toast.error("Couldn't add the comment. Try again."),
  });

  const split = useMutation({
    mutationFn: () =>
      api.post<{ timelines: Timeline[] }>("/timeline/split", {
        postId: post.id,
        selectedOptions: post.decisionOptions ?? [],
      }),
    onSuccess: async ({ timelines }) => {
      await queryClient.invalidateQueries({ queryKey: ["timelines"] });
      toast.success(`Split into ${timelines.length} timelines`);
      if (timelines[0]) onOpenTimeline?.(timelines[0].id);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "The split failed. Try again."),
  });

  const submitComment = (e: FormEvent) => {
    e.preventDefault();
    if (comment.trim() && !addComment.isPending) addComment.mutate();
  };

  const options = post.decisionOptions ?? [];

  return (
    <article
      className="flex flex-col gap-3 rounded-[3px] bg-print px-6 py-5"
      style={selected && ink ? { boxShadow: `-4px 4px 0 ${ink}` } : undefined}
    >
      <div className="flex justify-between gap-4 text-[13px] text-graphite tabular-nums">
        <span>{post.isDecisionPoint ? "Decision" : "Post"}</span>
        <time dateTime={post.createdAt}>{format(new Date(post.createdAt), "d MMM yyyy")}</time>
      </div>

      <p className={cn("whitespace-pre-line font-serif", post.isDecisionPoint ? "text-[22px] leading-[1.5]" : "text-lg leading-[1.65]")}>
        {post.content}
      </p>

      {post.isDecisionPoint && options.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {options.map((option, i) => (
            <li key={option} className="rounded-[3px] border-2 px-4 py-3.5 text-[15px] font-semibold" style={{ borderColor: optionInk(i) }}>
              {option}
            </li>
          ))}
        </ul>
      )}

      {post.isDecisionPoint &&
        (splitInto.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold">Split into</p>
            <div className="flex flex-wrap gap-2">
              {splitInto.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onOpenTimeline?.(t.id)}
                  className="min-h-11 rounded-[3px] border-2 px-4 text-sm font-semibold hover:bg-accent"
                  style={{ borderColor: inkFor(t.colorCode) }}
                >
                  {t.name || "Untitled timeline"}, {formatProbability(t.probabilityScore)}
                </button>
              ))}
            </div>
          </div>
        ) : options.length >= 2 ? (
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => split.mutate()}
              disabled={split.isPending}
              className="edge-plates min-h-12 rounded-[3px] bg-ink px-5 text-base font-semibold text-print disabled:opacity-60 disabled:shadow-none"
            >
              {split.isPending ? "Splitting…" : "Split this timeline"}
            </button>
            {split.isPending && (
              <p role="status" className="text-sm text-graphite">
                Playing out {options.length} timelines. This can take up to a minute.
              </p>
            )}
          </div>
        ) : null)}

      <div className="flex flex-wrap gap-1 border-t border-rule pt-2 text-sm">
        <button
          type="button"
          aria-pressed={liked}
          onClick={() => toggleLike.mutate()}
          disabled={toggleLike.isPending}
          className={cn("min-h-11 rounded-[3px] px-3 hover:bg-accent", liked && "font-bold")}
        >
          {liked ? "Liked" : "Like"}
          {likeCount > 0 && <span className="tabular-nums"> ({likeCount})</span>}
        </button>
        <button
          type="button"
          aria-expanded={showComments}
          aria-controls={`${id}-comments`}
          onClick={() => setShowComments((v) => !v)}
          className="min-h-11 rounded-[3px] px-3 hover:bg-accent"
        >
          {comments.length === 0 ? "Comment" : `${comments.length} ${comments.length === 1 ? "comment" : "comments"}`}
        </button>
      </div>

      {showComments && (
        <div id={`${id}-comments`} className="flex flex-col gap-3">
          {comments.map((c) => (
            <p key={c.id} className="border-l-2 border-rule pl-3 font-serif text-base leading-[1.6]">
              {c.content}
            </p>
          ))}
          <form onSubmit={submitComment} className="flex gap-2">
            <label htmlFor={`${id}-new-comment`} className="sr-only">
              Add a comment
            </label>
            <input
              id={`${id}-new-comment`}
              value={comment}
              maxLength={2000}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a comment"
              className="min-h-11 flex-1 rounded-[3px] border-[1.5px] border-graphite bg-stock px-3 font-serif text-base"
            />
            <button
              type="submit"
              disabled={!comment.trim() || addComment.isPending}
              className="min-h-11 rounded-[3px] border-[1.5px] border-ink px-4 text-sm font-semibold disabled:opacity-50"
            >
              Add
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

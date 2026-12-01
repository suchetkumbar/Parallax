import { useId, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Post } from "@/stores/timelineStore";

const MAX_OPTIONS = 6;

export default function Composer({ timelineId }: { timelineId: string }) {
  const queryClient = useQueryClient();
  const id = useId();
  const [content, setContent] = useState("");
  const [isDecision, setIsDecision] = useState(false);
  const [options, setOptions] = useState<string[]>(["", ""]);

  const filledOptions = options.map((o) => o.trim()).filter(Boolean);
  const canPost = content.trim().length > 0 && (!isDecision || filledOptions.length >= 2);

  const createPost = useMutation({
    mutationFn: () =>
      api.post<Post>("/posts/create", {
        timelineId,
        content: content.trim(),
        isDecisionPoint: isDecision,
        decisionOptions: isDecision ? filledOptions : undefined,
      }),
    onSuccess: () => {
      setContent("");
      setIsDecision(false);
      setOptions(["", ""]);
      queryClient.invalidateQueries({ queryKey: ["posts", timelineId] });
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      toast.success(isDecision ? "Decision posted" : "Posted");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Couldn't post. Try again."),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (canPost && !createPost.isPending) createPost.mutate();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-[3px] border-[1.5px] border-ink bg-print p-4">
      <label htmlFor={`${id}-content`} className="text-sm font-semibold">
        {isDecision ? "Describe the decision" : "Post to this timeline"}
      </label>
      <textarea
        id={`${id}-content`}
        rows={2}
        maxLength={5000}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={isDecision ? "Do I take the offer in Lisbon?" : "What happened today?"}
        className="resize-y bg-transparent font-serif text-lg leading-[1.6] placeholder:text-graphite"
      />

      {isDecision && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">Options (at least two)</legend>
          {options.map((option, i) => (
            <div key={i} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-6 w-1.5 shrink-0 rounded-full"
                style={{ background: i % 2 === 0 ? "hsl(var(--plate-red))" : "hsl(var(--plate-cyan))" }}
              />
              <label htmlFor={`${id}-opt-${i}`} className="sr-only">
                Option {i + 1}
              </label>
              <input
                id={`${id}-opt-${i}`}
                value={option}
                maxLength={300}
                onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
                placeholder={i === 0 ? "Take the offer" : i === 1 ? "Stay where I am" : `Option ${i + 1}`}
                className="min-h-11 flex-1 rounded-[3px] border-[1.5px] border-graphite bg-stock px-3 text-base"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => setOptions(options.filter((_, j) => j !== i))}
                  className="min-h-11 rounded-[3px] px-3 text-sm text-graphite hover:bg-accent"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          {options.length < MAX_OPTIONS && (
            <button
              type="button"
              onClick={() => setOptions([...options, ""])}
              className="min-h-11 self-start rounded-[3px] px-3 text-sm font-semibold hover:bg-accent"
            >
              Add an option
            </button>
          )}
        </fieldset>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={isDecision}
            onChange={(e) => setIsDecision(e.target.checked)}
            className="h-5 w-5 accent-[hsl(var(--ink))]"
          />
          This is a decision
        </label>
        <button
          type="submit"
          disabled={!canPost || createPost.isPending}
          className="min-h-11 rounded-[3px] bg-ink px-5 text-[15px] font-semibold text-print disabled:opacity-50"
        >
          {createPost.isPending ? "Posting…" : isDecision ? "Post decision" : "Post"}
        </button>
      </div>
    </form>
  );
}

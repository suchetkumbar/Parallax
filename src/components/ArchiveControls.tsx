import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Timeline } from "@/stores/timelineStore";
import { useUserStore } from "@/stores/userStore";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { inkFor } from "@/lib/inks";

/** Archive the given timeline (and its branches) after confirming. */
export function ArchiveTimelineButton({ timeline, branchCount, onArchived }: { timeline: Timeline; branchCount: number; onArchived?: () => void }) {
  const queryClient = useQueryClient();
  const name = timeline.name || "this timeline";

  const archive = useMutation({
    mutationFn: () => api.post<{ archived: string[] }>(`/timeline/${timeline.id}/archive`),
    onSuccess: ({ archived }) => {
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      toast.success(archived.length > 1 ? `Archived ${archived.length} timelines` : "Timeline archived");
      onArchived?.();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Couldn't archive it. Try again."),
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" disabled={archive.isPending} className="min-h-11 rounded-[3px] px-3 text-sm font-semibold hover:bg-accent disabled:opacity-50">
          {archive.isPending ? "Archiving…" : "Archive"}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-[3px] border-[1.5px] border-ink bg-print">
        <AlertDialogHeader>
          <AlertDialogTitle className="display text-2xl">Archive {name}?</AlertDialogTitle>
          <AlertDialogDescription className="font-serif text-base leading-[1.6] text-ink">
            {branchCount > 0
              ? `It and the ${branchCount} ${branchCount === 1 ? "timeline" : "timelines"} that branched from it will leave your map. `
              : "It will leave your map. "}
            Nothing is deleted: you can restore it from Archived timelines.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11 rounded-[3px]">Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={() => archive.mutate()} className="min-h-11 rounded-[3px] bg-ink text-print">
            Archive
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** List of archived timelines with a Restore action for each. */
export function ArchivedTimelines() {
  const queryClient = useQueryClient();
  const token = useUserStore((s) => s.token);

  const { data: archived } = useQuery({
    queryKey: ["timelines", "archived"],
    queryFn: () => api.get<Timeline[]>("/timeline/list?archived=true"),
    enabled: !!token,
  });

  const restore = useMutation({
    mutationFn: (id: string) => api.post<{ restored: string[] }>(`/timeline/${id}/restore`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timelines"] });
      toast.success("Timeline restored");
    },
    onError: () => toast.error("Couldn't restore it. Try again."),
  });

  if (!archived || archived.length === 0) return null;

  return (
    <details className="flex flex-col gap-2">
      <summary className="min-h-11 cursor-pointer py-2.5 text-[15px] font-bold text-graphite">
        Archived timelines ({archived.length})
      </summary>
      <ul className="flex flex-col gap-1 pt-1">
        {archived.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-2 border-l-2 pl-2.5" style={{ borderLeftColor: inkFor(t.colorCode) }}>
            <span className="min-w-0 truncate text-[15px] text-graphite">{t.name || "Untitled timeline"}</span>
            <button
              type="button"
              onClick={() => restore.mutate(t.id)}
              disabled={restore.isPending}
              className="min-h-11 shrink-0 rounded-[3px] px-3 text-sm font-semibold hover:bg-accent disabled:opacity-50"
            >
              Restore
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

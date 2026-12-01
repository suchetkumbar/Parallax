import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface DecisionOption {
  label: string;
  color: string;
  probability: number;
}

interface DecisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  question: string;
  options: DecisionOption[];
  onSplit?: (option: DecisionOption) => void;
}

export default function DecisionModal({ isOpen, onClose, question, options, onSplit }: DecisionModalProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg rounded-[3px] border-[1.5px] border-ink bg-print">
        <DialogHeader>
          <DialogTitle className="display text-2xl">Decision point</DialogTitle>
          <DialogDescription className="font-serif text-lg leading-[1.5] text-ink">{question}</DialogDescription>
        </DialogHeader>

        <div role="radiogroup" aria-label="Options" className="flex flex-col gap-3">
          {options.map((opt, i) => {
            const selected = selectedIndex === i;
            return (
              <button
                key={opt.label}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setSelectedIndex(i)}
                className={cn(
                  "flex flex-col gap-2 rounded-[3px] border-2 bg-print p-4 text-left",
                  selectedIndex !== null && !selected && "opacity-60"
                )}
                style={{ borderColor: opt.color, boxShadow: selected ? `-4px 4px 0 ${opt.color}` : undefined }}
              >
                <span className="text-[15px] font-semibold">{opt.label}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span className="block h-full" style={{ width: `${opt.probability}%`, background: opt.color }} />
                </span>
                <span className="text-sm text-graphite tabular-nums">{opt.probability}% likely</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={selectedIndex === null}
          onClick={() => selectedIndex !== null && onSplit?.(options[selectedIndex])}
          className="edge-plates min-h-12 w-full rounded-[3px] bg-ink text-base font-semibold text-print disabled:opacity-50 disabled:shadow-none"
        >
          Split this timeline
        </button>
      </DialogContent>
    </Dialog>
  );
}

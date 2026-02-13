import { useRef, useEffect, useState } from "react";
import gsap from "gsap";
import { X, Zap, GitFork } from "lucide-react";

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
}

export default function DecisionModal({ isOpen, onClose, question, options }: DecisionModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen && contentRef.current && overlayRef.current) {
      gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.3 });
      gsap.fromTo(
        contentRef.current,
        { scale: 0.9, opacity: 0, y: 20 },
        { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.7)" }
      );
      // Animate options
      const opts = contentRef.current.querySelectorAll(".decision-option");
      gsap.from(opts, {
        x: -30,
        opacity: 0,
        duration: 0.4,
        stagger: 0.1,
        delay: 0.3,
        ease: "power2.out",
      });
    }
  }, [isOpen]);

  const handleSelect = (index: number) => {
    setSelectedIndex(index);
    if (contentRef.current) {
      const opts = contentRef.current.querySelectorAll(".decision-option");
      opts.forEach((opt, i) => {
        if (i !== index) {
          gsap.to(opt, { opacity: 0.3, scale: 0.95, duration: 0.3 });
        } else {
          gsap.to(opt, {
            scale: 1.05,
            boxShadow: `0 0 30px ${options[i].color}40`,
            duration: 0.4,
            ease: "power2.out",
          });
        }
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div ref={overlayRef} className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
      <div
        ref={contentRef}
        className="glass relative w-full max-w-lg p-6 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
            <Zap className="w-4 h-4 text-accent" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">Decision Point</h3>
        </div>

        <p className="text-foreground/80 mb-6 font-medium">{question}</p>

        <div className="space-y-3">
          {options.map((opt, i) => (
            <button
              key={i}
              className="decision-option glass w-full text-left p-4 rounded-lg flex items-center gap-4 transition-all duration-300 hover:border-opacity-50"
              style={{ borderColor: opt.color + "40" }}
              onClick={() => handleSelect(i)}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                style={{ background: opt.color + "20", border: `1px solid ${opt.color}60` }}
              >
                <GitFork className="w-4 h-4" style={{ color: opt.color }} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{opt.label}</p>
                <div className="mt-1.5 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${opt.probability}%`,
                      background: opt.color,
                      boxShadow: `0 0 8px ${opt.color}80`,
                    }}
                  />
                </div>
                <p className="text-xs font-mono text-muted-foreground mt-1">{opt.probability}% probability</p>
              </div>
            </button>
          ))}
        </div>

        {selectedIndex !== null && (
          <button className="mt-5 w-full py-3 rounded-lg font-semibold text-sm holo-gradient text-primary-foreground transition-all hover:scale-[1.02] active:scale-[0.98]">
            Split Timeline →
          </button>
        )}
      </div>
    </div>
  );
}

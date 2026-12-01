import { useEffect, useRef, type CSSProperties, type ElementType } from "react";
import { cn } from "@/lib/utils";

interface PlatesProps {
  /** The text printed on both plates. */
  text: string;
  /** Horizontal offset of the cyan plate, in px. 0 = in register. */
  offset?: number;
  /** Shift the cyan plate with the pointer (real parallax). Off under reduced motion. */
  follow?: boolean;
  as?: ElementType;
  className?: string;
}

/**
 * Text printed twice, red under cyan, multiplied where they overlap.
 * The cyan copy is decorative and hidden from assistive tech.
 */
export default function Plates({ text, offset = 6, follow = false, as: Tag = "span", className }: PlatesProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!follow) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const t = e.clientX / Math.max(window.innerWidth, 1) - 0.5;
        ref.current?.style.setProperty("--plate-offset", `${Math.round(t * 28)}px`);
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [follow]);

  return (
    <Tag ref={ref} className={cn("plates", className)} style={{ "--plate-offset": `${offset}px` } as CSSProperties}>
      <span className="plate-red">{text}</span>
      <span className="plate-cyan" aria-hidden="true">
        {text}
      </span>
    </Tag>
  );
}

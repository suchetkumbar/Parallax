import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

// Parallax is light-only, so toasts don't follow the OS theme
const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    theme="light"
    className="toaster group"
    toastOptions={{
      classNames: {
        toast:
          "group toast group-[.toaster]:rounded-[3px] group-[.toaster]:border-[1.5px] group-[.toaster]:border-ink group-[.toaster]:bg-print group-[.toaster]:text-ink group-[.toaster]:shadow-none group-[.toaster]:font-sans",
        description: "group-[.toast]:text-graphite group-[.toast]:font-serif",
        actionButton: "group-[.toast]:bg-ink group-[.toast]:text-print",
        cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-graphite",
      },
    }}
    {...props}
  />
);

export { Toaster };

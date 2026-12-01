import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Plates from "@/components/Plates";

interface AuthShellProps {
  title: string;
  intro: string;
  children: ReactNode;
  footer: ReactNode;
}

export default function AuthShell({ title, intro, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-stock">
      <header className="mx-auto w-full max-w-[1280px] px-6 py-7 sm:px-10">
        <Link to="/" className="display text-xl no-underline">
          Parallax
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-[1100px] flex-1 items-center gap-12 px-6 pb-16 sm:px-10 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Plates as="h1" text={title} offset={5} className="display text-[clamp(44px,6vw,75px)] leading-[0.95]" />
          <p className="max-w-[440px] font-serif text-xl leading-[1.5] text-graphite">{intro}</p>
        </div>

        <div className="flex flex-col gap-5 rounded-[3px] border-[1.5px] border-ink bg-print p-6 sm:p-8">
          {children}
          <p className="text-[15px] text-graphite">{footer}</p>
        </div>
      </main>
    </div>
  );
}

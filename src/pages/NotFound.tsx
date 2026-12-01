import { Link, useLocation } from "react-router-dom";
import Plates from "@/components/Plates";

const NotFound = () => {
  const location = useLocation();

  return (
    <main className="flex min-h-screen flex-col items-start justify-center gap-6 bg-stock px-6 sm:px-16">
      <Plates as="h1" text="404" offset={12} className="display text-[clamp(96px,18vw,220px)] leading-none" />
      <p className="max-w-[560px] font-serif text-xl leading-[1.5]">
        Nothing exists at <span className="font-sans font-semibold">{location.pathname}</span> in this timeline.
      </p>
      <Link to="/" className="min-h-11 rounded-[3px] border-[1.5px] border-ink px-5 py-3 font-semibold no-underline hover:bg-accent">
        Go to the home page
      </Link>
    </main>
  );
};

export default NotFound;

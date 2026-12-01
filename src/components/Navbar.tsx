import { Link, NavLink, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUserStore } from "@/stores/userStore";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, token, logout } = useUserStore();

  const { data: paradoxes } = useQuery({
    queryKey: ["paradoxes"],
    queryFn: () => api.get<{ id: string }[]>("/paradox/list"),
    enabled: !!token,
  });
  const openParadoxes = paradoxes?.length ?? 0;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "border-b-[3px] px-3.5 py-3 text-[15px] no-underline",
      isActive ? "border-ink font-bold" : "border-transparent hover:border-rule"
    );

  const handleLogout = () => {
    logout();
    api.setToken(null);
    queryClient.clear();
    navigate("/");
  };

  const initial = (user?.username || user?.email || "?").charAt(0).toUpperCase();

  return (
    <header className="border-b-[1.5px] border-ink bg-stock">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-3 sm:px-8">
        <Link to="/" className="display text-xl no-underline">
          Parallax
        </Link>

        <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
          <NavLink to="/timeline" className={linkClass}>
            Timelines
          </NavLink>
          <NavLink to="/ghost" className={linkClass}>
            Alternate selves
          </NavLink>
          <NavLink to="/paradoxes" className={linkClass}>
            Paradoxes{openParadoxes > 0 && <span className="tabular-nums"> ({openParadoxes})</span>}
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink bg-print text-[15px] font-bold"
          >
            {initial}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-11 rounded-[3px] px-3 text-[15px] hover:bg-accent"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}

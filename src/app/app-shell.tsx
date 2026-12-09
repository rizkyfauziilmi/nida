import { MoonStar } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router";
import { cn } from "@/lib/utils";

export function AppShell() {
  const location = useLocation();
  const settingsActive =
    location.pathname.startsWith("/settings") ||
    location.pathname.startsWith("/credits");

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <NavLink
            to="/"
            end
            className="flex items-center gap-3 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground">
              <MoonStar className="size-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight">Nida</span>
          </NavLink>

          <nav aria-label="Main" className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  isActive && "bg-secondary text-foreground",
                )
              }
            >
              Today
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  (isActive || settingsActive) &&
                    "bg-secondary text-foreground",
                )
              }
            >
              Settings
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}

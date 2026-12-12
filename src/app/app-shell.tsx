import { CalendarDays, Settings2 } from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router";
import { useMessages } from "@/app/language-context";
import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/utils";

export function AppShell() {
  const messages = useMessages();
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
            className="flex items-center gap-2.5 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <BrandMark />
            <span className="flex flex-col">
              <span className="text-sm leading-none font-semibold tracking-tight">
                {messages.brand.name}
              </span>
              <span className="mt-1.5 text-[0.625rem] leading-none tracking-[0.14em] text-muted-foreground uppercase">
                {messages.brand.tagline}
              </span>
            </span>
          </NavLink>

          <nav
            aria-label={messages.nav.main}
            className="flex items-center gap-1 rounded-xl border border-border/70 bg-card p-1 shadow-xs"
          >
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  isActive && "bg-secondary text-foreground",
                )
              }
            >
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {messages.nav.today}
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  (isActive || settingsActive) &&
                    "bg-secondary text-foreground",
                )
              }
            >
              <Settings2 className="size-3.5" aria-hidden="true" />
              {messages.nav.settings}
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

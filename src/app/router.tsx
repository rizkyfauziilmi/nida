import { MoonStar } from "lucide-react";
import { useState } from "react";
import { createMemoryRouter, NavLink, Outlet } from "react-router";
import { RouterProvider } from "react-router/dom";
import { cn } from "@/lib/utils";
import { CreditsRoute } from "@/routes/credits";
import { SettingsRoute } from "@/routes/settings";
import { TodayRoute } from "@/routes/today";

function AppShell() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground">
              <MoonStar className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight">Nida</p>
              <p className="text-xs text-muted-foreground">Prayer, quietly.</p>
            </div>
          </div>

          <nav aria-label="Main" className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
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
                  "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                  isActive && "bg-secondary text-foreground",
                )
              }
            >
              Settings
            </NavLink>
            <NavLink
              to="/credits"
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                  isActive && "bg-secondary text-foreground",
                )
              }
            >
              Credits
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

const routes = [
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <TodayRoute /> },
      { path: "settings", element: <SettingsRoute /> },
      { path: "credits", element: <CreditsRoute /> },
    ],
  },
];

export function AppRouter() {
  // Create the router when the shell mounts so a reset returns to Today instead
  // of reopening the stale settings page.
  const [router] = useState(() =>
    createMemoryRouter(routes, { initialEntries: ["/"] }),
  );

  return <RouterProvider router={router} />;
}

import { useState } from "react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppShell } from "@/components/app-shell";
import { CreditsRoute } from "@/routes/credits";
import { SettingsRoute } from "@/routes/settings";
import { TodayRoute } from "@/routes/today";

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

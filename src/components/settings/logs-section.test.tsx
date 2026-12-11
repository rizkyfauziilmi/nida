import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { LogsSection } from "@/components/settings/logs-section";
import { toast } from "@/components/ui/toast";
import type { LogEntry } from "@/lib/ipc/logs";
import { renderWithQuery } from "@/test/render";

const { listeners } = vi.hoisted(() => ({
  listeners: [] as Array<(event: { payload: LogEntry }) => void>,
}));

vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn(
    async (_name: string, handler: (event: { payload: LogEntry }) => void) => {
      listeners.push(handler);
      return () => undefined;
    },
  ),
}));

const entries: LogEntry[] = [
  {
    id: 1,
    timestamp: "2026-12-08T09:00:00Z",
    level: "info",
    source: "app",
    message: "Application started",
    detail: null,
  },
  {
    id: 2,
    timestamp: "2026-12-08T10:00:00Z",
    level: "error",
    source: "desktop",
    message: "Tray unavailable",
    detail: { error: "No tray host" },
  },
  {
    id: 3,
    timestamp: "2026-12-08T10:01:00Z",
    level: "debug",
    source: "prayer",
    message: "Prayer-time calculation completed",
    detail: {
      date: "2026-12-08",
      latitude: -6.2,
      longitude: 106.8,
      timezone: "Asia/Jakarta",
      method: "Hanafi",
    },
  },
];

const calls: { command: string; payload: unknown }[] = [];

beforeEach(() => {
  calls.length = 0;
  listeners.length = 0;
  mockIPC((command, payload) => {
    calls.push({ command, payload });
    if (command === "list_logs") return [...entries];
    if (command === "clear_logs") return null;
    if (command === "open_issue_report") return null;
    return null;
  });
});

afterEach(() => {
  clearMocks();
  cleanup();
  vi.restoreAllMocks();
});

describe("LogsSection", () => {
  test("reports a failed log load by toast", async () => {
    mockIPC((command) => {
      if (command === "list_logs") {
        throw new Error("Log file unreadable.");
      }
    });
    const addToast = vi.spyOn(toast, "add");

    renderWithQuery(<LogsSection />);

    await waitFor(() => {
      expect(addToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Could not load logs",
          type: "error",
          description: expect.stringContaining("Log file unreadable."),
        }),
      );
    });
  });

  test("loads entries newest at the bottom and filters by search text", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LogsSection />);

    expect(await screen.findByText("Application started")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Application started");
    expect(rows[2]).toHaveTextContent("Prayer-time calculation completed");

    await user.type(
      screen.getByRole("textbox", { name: "Search logs" }),
      "started",
    );

    expect(screen.getByText("Application started")).toBeInTheDocument();
    expect(screen.queryByText("Tray unavailable")).not.toBeInTheDocument();
    expect(screen.getByText("Showing 1 of 3 entries")).toBeInTheDocument();
  });

  test("shows raw detail JSON on the logs page", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LogsSection />);
    await screen.findByText("Prayer-time calculation completed");

    const row = screen
      .getAllByRole("listitem")
      .find((item) => item.textContent?.includes("Prayer-time")) as HTMLElement;
    await user.click(within(row).getByRole("button", { name: "Details" }));

    expect(within(row).getByText(/"latitude": -6.2/)).toBeInTheDocument();
    expect(
      within(row).getByText(/"timezone": "Asia\/Jakarta"/),
    ).toBeInTheDocument();
    expect(within(row).getByText(/"method": "Hanafi"/)).toBeInTheDocument();
  });

  test("uses a different trigger for entries without details", async () => {
    renderWithQuery(<LogsSection />);
    await screen.findByText("Application started");

    const row = screen
      .getAllByRole("listitem")
      .find((item) =>
        item.textContent?.includes("Application started"),
      ) as HTMLElement;
    const trigger = within(row).getByRole("button", { name: "No details" });

    expect(trigger).toBeDisabled();
    expect(trigger.querySelector(".lucide-minus")).toBeTruthy();
  });

  test("filters entries by log level", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LogsSection />);
    await screen.findByText("Tray unavailable");

    await user.click(screen.getByRole("combobox", { name: "Filter log type" }));
    await user.click(await screen.findByRole("option", { name: "Info" }));

    expect(screen.getByText("Application started")).toBeInTheDocument();
    expect(screen.queryByText("Tray unavailable")).not.toBeInTheDocument();
  });

  test("shows debug entries by default and uses the debug badge variant", async () => {
    renderWithQuery(<LogsSection />);

    await screen.findByText("Prayer-time calculation completed");
    expect(screen.getByText("debug")).toHaveAttribute(
      "data-variant",
      "outline",
    );
    expect(screen.getByText("error")).toHaveAttribute(
      "data-variant",
      "destructive",
    );
    expect(
      screen
        .getByText("Prayer-time calculation completed")
        .closest("[data-slot=scroll-area-viewport]"),
    ).toBeTruthy();
  });

  test("appends live log events", async () => {
    renderWithQuery(<LogsSection />);
    await screen.findByText("Application started");

    act(() => {
      listeners[0]?.({
        payload: {
          id: 4,
          timestamp: "2026-12-08T10:02:00Z",
          level: "info",
          source: "settings",
          message: "Settings saved",
          detail: { method: "Hanafi" },
        },
      });
    });

    expect(await screen.findByText("Settings saved")).toBeInTheDocument();
  });

  test("shows a scroll-to-newest button after the user scrolls up", async () => {
    renderWithQuery(<LogsSection />);
    await screen.findByText("Application started");

    const viewport = document.querySelector(
      "[data-slot=scroll-area-viewport]",
    ) as HTMLElement;
    Object.defineProperty(viewport, "scrollHeight", {
      value: 1_000,
      configurable: true,
    });
    Object.defineProperty(viewport, "clientHeight", {
      value: 400,
      configurable: true,
    });
    Object.defineProperty(viewport, "scrollTop", {
      value: 0,
      writable: true,
      configurable: true,
    });

    fireEvent.scroll(viewport);

    const button = await screen.findByRole("button", {
      name: "Scroll to newest log",
    });
    await userEvent.setup().click(button);

    expect(
      screen.queryByRole("button", { name: "Scroll to newest log" }),
    ).toBeNull();
    expect(viewport.scrollTop).toBe(1_000);
  });

  test("clears local entries after confirmation", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LogsSection />);
    await screen.findByText("Tray unavailable");

    await user.click(screen.getByRole("button", { name: "Clear" }));
    await user.click(screen.getByRole("button", { name: "Clear logs" }));

    await waitFor(() =>
      expect(calls.some(({ command }) => command === "clear_logs")).toBe(true),
    );
    expect(screen.getByText("No logs yet")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Clear application logs?" }),
    ).toBeNull();
  });

  test("creates an issue with diagnostics and closes the dialog", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LogsSection />);
    await screen.findByText("Tray unavailable");

    await user.click(screen.getByRole("button", { name: "Report a Bug" }));
    expect(
      screen.getByRole("heading", {
        name: "Include diagnostics in GitHub draft?",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create Issue" }));

    expect(
      calls.some(({ command, payload }) => {
        const args = payload as { kind?: string; includeLogs?: boolean };
        return (
          command === "open_issue_report" &&
          args.kind === "bug" &&
          args.includeLogs
        );
      }),
    ).toBe(true);
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", {
          name: "Include diagnostics in GitHub draft?",
        }),
      ).toBeNull(),
    );
  });
});

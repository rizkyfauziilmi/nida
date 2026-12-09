import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, test } from "vitest";
import { CreditsRoute } from "@/routes/credits";

function renderCredits() {
  render(
    <MemoryRouter>
      <CreditsRoute />
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe("CreditsRoute", () => {
  test("shows direct library licenses and bundled GeoNames attribution", () => {
    renderCredits();

    expect(
      screen.getByRole("heading", { name: "Credits", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText("mawaqit", { exact: true })).toBeInTheDocument();
    expect(
      screen.getByText("tauri-plugin-opener", { exact: true }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("License: CC BY 4.0 · Source: geonames.org"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Contains GeoNames data from cities15000/),
    ).toBeInTheDocument();
    expect(screen.getByText("Kaaba icon")).toBeInTheDocument();
    expect(
      screen.getByText(/License: CC BY 4.0 · Author: Emoji One/),
    ).toBeInTheDocument();
  });

  test("links back to the About section", () => {
    renderCredits();

    expect(screen.getByRole("link", { name: "Back to About" })).toHaveAttribute(
      "href",
      "/settings?section=about",
    );
  });
});

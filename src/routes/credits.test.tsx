import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { CreditsRoute } from "./credits";

afterEach(cleanup);

describe("CreditsRoute", () => {
  test("shows direct library licenses and bundled GeoNames attribution", () => {
    render(<CreditsRoute />);

    expect(
      screen.getByRole("heading", { name: "Credits", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText("mawaqit", { exact: true })).toBeInTheDocument();
    expect(
      screen.getByText("License: CC BY 4.0 · Source: geonames.org"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Contains GeoNames data from cities15000/),
    ).toBeInTheDocument();
  });
});

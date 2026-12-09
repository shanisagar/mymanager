import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

test("shows a setup message when the database is not configured", () => {
  render(<MemoryRouter><App /></MemoryRouter>);
  expect(screen.getByText(/isn.t connected to its database/i)).toBeInTheDocument();
});

test("shows the app name", () => {
  render(<MemoryRouter><App /></MemoryRouter>);
  expect(screen.getAllByText("Caretaka").length).toBeGreaterThan(0);
});

test("the page title and favicon are branded Caretaka", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync("index.html", "utf8");
  expect(html).toContain("<title>Caretaka</title>");
  expect(html).toContain("favicon.svg");
});

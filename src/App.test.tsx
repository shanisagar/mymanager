import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

test("shows the app name", () => {
  render(<MemoryRouter><App /></MemoryRouter>);
  expect(screen.getAllByText("My Manager").length).toBeGreaterThan(0);
});

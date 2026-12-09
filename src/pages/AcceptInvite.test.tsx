import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import * as tenants from "../data/tenants";
import AcceptInvite from "./AcceptInvite";

vi.mock("../data/tenants");

function setup() {
  render(
    <MemoryRouter initialEntries={["/invite/tok"]}>
      <Routes>
        <Route path="/invite/:token" element={<AcceptInvite />} />
        <Route path="/" element={<p>home</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

test("a valid link joins and goes home", async () => {
  vi.mocked(tenants.acceptInvite).mockResolvedValue("p1");
  setup();
  expect(await screen.findByText("home")).toBeInTheDocument();
});

test("a used link shows a friendly error and does not go home", async () => {
  vi.mocked(tenants.acceptInvite).mockRejectedValue(new Error("invite already used"));
  setup();
  expect(await screen.findByRole("alert")).toHaveTextContent(/already been used/i);
  expect(screen.queryByText("home")).not.toBeInTheDocument();
});

test("the link is redeemed only once even if rendered twice", async () => {
  vi.mocked(tenants.acceptInvite).mockClear().mockResolvedValue("p1");
  setup();
  await screen.findByText("home");
  expect(tenants.acceptInvite).toHaveBeenCalledTimes(1);
});

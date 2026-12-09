import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import RequireAuth from "./RequireAuth";
import { useAuth } from "./useAuth";

vi.mock("./useAuth");
const mocked = vi.mocked(useAuth);

function setup() {
  render(
    <MemoryRouter initialEntries={["/secret"]}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/secret" element={<RequireAuth><p>secret</p></RequireAuth>} />
      </Routes>
    </MemoryRouter>,
  );
}
const base = { recovering: false, signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), requestPasswordReset: vi.fn(), updatePassword: vi.fn() };

test("redirects to /login when signed out", () => {
  mocked.mockReturnValue({ ...base, user: null, loading: false });
  setup();
  expect(screen.getByText("login page")).toBeInTheDocument();
});

test("renders children when signed in", () => {
  mocked.mockReturnValue({ ...base, user: { id: "u1" } as never, loading: false });
  setup();
  expect(screen.getByText("secret")).toBeInTheDocument();
});

test("shows nothing while loading", () => {
  mocked.mockReturnValue({ ...base, user: null, loading: true });
  setup();
  expect(screen.queryByText("login page")).not.toBeInTheDocument();
  expect(screen.queryByText("secret")).not.toBeInTheDocument();
});

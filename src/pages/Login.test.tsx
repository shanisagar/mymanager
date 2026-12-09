import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { useAuth } from "../auth/useAuth";
import Login from "./Login";

vi.mock("../auth/useAuth");
const requestPasswordReset = vi.fn();
beforeEach(() => {
  requestPasswordReset.mockReset().mockResolvedValue(undefined);
  vi.mocked(useAuth).mockReturnValue({ user: null, loading: false, recovering: false, signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), requestPasswordReset, updatePassword: vi.fn() });
});

test("forgot password sends the reset email and tells the person to check their inbox", async () => {
  render(<MemoryRouter><Login /></MemoryRouter>);
  await userEvent.click(screen.getByRole("button", { name: /forgot password/i }));
  await userEvent.type(screen.getByLabelText(/email/i), "me@x.test");
  await userEvent.click(screen.getByRole("button", { name: /send reset link/i }));
  expect(requestPasswordReset).toHaveBeenCalledWith("me@x.test");
  expect(await screen.findByText(/check your email/i)).toBeInTheDocument();
});

test("a failed reset request shows the error", async () => {
  requestPasswordReset.mockRejectedValue(new Error("rate limit"));
  render(<MemoryRouter><Login /></MemoryRouter>);
  await userEvent.click(screen.getByRole("button", { name: /forgot password/i }));
  await userEvent.type(screen.getByLabelText(/email/i), "me@x.test");
  await userEvent.click(screen.getByRole("button", { name: /send reset link/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent("rate limit");
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { useAuth } from "../auth/useAuth";
import SetNewPassword from "./SetNewPassword";

vi.mock("../auth/useAuth");
const updatePassword = vi.fn();
beforeEach(() => {
  updatePassword.mockReset().mockResolvedValue(undefined);
  vi.mocked(useAuth).mockReturnValue({ user: { id: "u" } as never, loading: false, recovering: true, signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), requestPasswordReset: vi.fn(), updatePassword });
});
const fill = async (a: string, b: string) => {
  await userEvent.type(screen.getByLabelText(/^new password/i), a);
  await userEvent.type(screen.getByLabelText(/confirm/i), b);
  await userEvent.click(screen.getByRole("button", { name: /save new password/i }));
};

test("saves the new password when both entries match", async () => {
  render(<MemoryRouter><SetNewPassword /></MemoryRouter>);
  await fill("secret12", "secret12");
  expect(updatePassword).toHaveBeenCalledWith("secret12");
});

test("does not save when the two entries differ", async () => {
  render(<MemoryRouter><SetNewPassword /></MemoryRouter>);
  await fill("secret12", "secret13");
  expect(updatePassword).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(/don.t match/i);
});

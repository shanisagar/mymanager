import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import * as people from "../data/people";
import People from "./People";

vi.mock("../data/people");
vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { id: "me" } }) }));

const members = [
  { id: "m1", user_id: "me", role: "manager" as const, name: "Me" },
  { id: "m2", user_id: "o1", role: "owner" as const, name: "Omar" },
  { id: "m3", user_id: "c1", role: "cleaner" as const, name: "Chloe" },
  { id: "m4", user_id: "m9", role: "manager" as const, name: "Max" },
];
beforeEach(() => { vi.mocked(people.listMembers).mockResolvedValue(members); vi.mocked(people.removeMember).mockResolvedValue(); });

test("lists everyone with their role, calling the owner view-only", async () => {
  render(<People propertyId="p1" canManage />);
  expect(await screen.findByText("Chloe")).toBeInTheDocument();
  expect(screen.getByText(/owner \(view only\)/i)).toBeInTheDocument();
});

test("a manager can remove a cleaner or another manager, not themselves or the owner", async () => {
  render(<People propertyId="p1" canManage />);
  const li = (n: string) => screen.getByText(n).closest("li")!;
  await screen.findByText("Chloe");
  expect(within(li("Me")).queryByRole("button", { name: /remove/i })).toBeNull();
  expect(within(li("Omar")).queryByRole("button", { name: /remove/i })).toBeNull();
  expect(within(li("Chloe")).getByRole("button", { name: /remove/i })).toBeInTheDocument();
  expect(within(li("Max")).getByRole("button", { name: /remove/i })).toBeInTheDocument();
});

test("removing asks for confirmation, then removes and refreshes the list", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  render(<People propertyId="p1" canManage />);
  await userEvent.click(within((await screen.findByText("Chloe")).closest("li")!).getByRole("button", { name: /remove/i }));
  expect(confirm).toHaveBeenCalled();
  expect(people.removeMember).toHaveBeenCalledWith("m3");
  expect(people.listMembers).toHaveBeenCalledTimes(2);
});

test("cancelling the confirmation removes nobody", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<People propertyId="p1" canManage />);
  await userEvent.click(within((await screen.findByText("Chloe")).closest("li")!).getByRole("button", { name: /remove/i }));
  expect(people.removeMember).not.toHaveBeenCalled();
});

test("without manage rights there are no remove buttons", async () => {
  render(<People propertyId="p1" canManage={false} />);
  await screen.findByText("Chloe");
  expect(screen.queryByRole("button", { name: /remove/i })).toBeNull();
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import * as props from "../data/properties";
import PropertyDetail from "./PropertyDetail";
import Properties from "./Properties";

vi.mock("../data/properties");
vi.mock("../data/people", () => ({ listMembers: vi.fn(async () => []), removeMember: vi.fn(), updateProperty: vi.fn() }));
vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("../data/memberships", () => ({ myRoles: vi.fn(async () => [{ propertyId: "p1", role: "manager", unitId: null }]), isSuperAdmin: vi.fn(async () => false) }));

test("shows an empty state with an Add your first property button when the list is empty", async () => {
  vi.mocked(props.listProperties).mockResolvedValue([]);
  render(<MemoryRouter><Properties canAdd /></MemoryRouter>);
  expect(await screen.findByRole("button", { name: /add your first property/i })).toBeInTheDocument();
});

test("adding a unit shows it in the list", async () => {
  vi.mocked(props.listUnits).mockResolvedValue([]);
  vi.mocked(props.listProperties).mockResolvedValue([{ id: "p1", name: "Block A", address: "x" }]);
  vi.mocked(props.createUnit).mockResolvedValue({ id: "u1", property_id: "p1", label: "1A" });
  render(
    <MemoryRouter initialEntries={["/p/p1"]}>
      <Routes><Route path="/p/:id" element={<PropertyDetail />} /></Routes>
    </MemoryRouter>,
  );
  await userEvent.type(await screen.findByLabelText(/unit name/i), "1A");
  await userEvent.click(screen.getByRole("button", { name: /add unit/i }));
  expect(await screen.findByText("1A")).toBeInTheDocument();
});

test("a view-only owner sees the units but no add form", async () => {
  const mem = await import("../data/memberships");
  vi.mocked(mem.myRoles).mockResolvedValueOnce([{ propertyId: "p1", role: "owner", unitId: null }]);
  vi.mocked(props.listUnits).mockResolvedValue([{ id: "u1", property_id: "p1", label: "1A" }]);
  vi.mocked(props.listProperties).mockResolvedValue([{ id: "p1", name: "Block A", address: "x" }]);
  render(<MemoryRouter initialEntries={["/p/p1"]}><Routes><Route path="/p/:id" element={<PropertyDetail />} /></Routes></MemoryRouter>);
  expect(await screen.findByText("1A")).toBeInTheDocument();
  expect(screen.queryByLabelText(/unit name/i)).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /invite/i })).not.toBeInTheDocument();
});

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import * as mem from "../data/memberships";
import * as props from "../data/properties";
import Home from "./Home";

vi.mock("../data/memberships");
vi.mock("../data/properties");

const A = { id: "pA", name: "Block A", address: "1 Main" };
const B = { id: "pB", name: "Block B", address: "2 Side" };
const show = () => render(<MemoryRouter><Home /></MemoryRouter>);

beforeEach(() => {
  vi.mocked(mem.isSuperAdmin).mockResolvedValue(false);
  vi.mocked(props.listProperties).mockResolvedValue([A, B]);
  vi.mocked(props.listUnits).mockResolvedValue([{ id: "u1", property_id: "pA", label: "1A" }]);
});

test("manager home lists their properties and cannot add properties", async () => {
  vi.mocked(mem.myRoles).mockResolvedValue([{ propertyId: "pA", role: "manager", unitId: null }, { propertyId: "pB", role: "manager", unitId: null }]);
  show();
  expect(await screen.findByText("Block A")).toBeInTheDocument();
  expect(screen.getByText("Block B")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /add (your first )?property/i })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /admin overview/i })).not.toBeInTheDocument();
});

test("owner home shows the property for viewing, with no add button", async () => {
  vi.mocked(mem.myRoles).mockResolvedValue([{ propertyId: "pA", role: "owner", unitId: null }]);
  vi.mocked(props.listProperties).mockResolvedValue([A]);
  show();
  expect(await screen.findByText("Block A")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /add (your first )?property/i })).not.toBeInTheDocument();
});

test("super admin home lists every property and shows a Super admin label", async () => {
  vi.mocked(mem.isSuperAdmin).mockResolvedValue(true);
  vi.mocked(mem.myRoles).mockResolvedValue([]);
  show();
  expect(await screen.findByText("Block B")).toBeInTheDocument();
  expect(screen.getByText(/super admin/i)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /admin overview/i })).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: /add property/i })).toBeInTheDocument();
});

test("tenant home shows only their unit and no add buttons", async () => {
  vi.mocked(mem.myRoles).mockResolvedValue([{ propertyId: "pA", role: "tenant", unitId: "u1" }]);
  vi.mocked(props.listProperties).mockResolvedValue([A]);
  show();
  expect(await screen.findByText(/1A/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /add/i })).not.toBeInTheDocument();
  expect(screen.queryByText("Block B")).not.toBeInTheDocument();
});

test("person with no memberships is told to ask for an invite and cannot create a property", async () => {
  vi.mocked(mem.myRoles).mockResolvedValue([]);
  vi.mocked(props.listProperties).mockResolvedValue([]);
  show();
  expect((await screen.findAllByText(/ask your administrator for an invite link/i)).length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: /add (your first )?property/i })).not.toBeInTheDocument();
});

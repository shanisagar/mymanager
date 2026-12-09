import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import * as admin from "../data/admin";
import * as props from "../data/properties";
import * as tenants from "../data/tenants";
import Admin from "./Admin";

vi.mock("../data/admin");
vi.mock("../data/properties");
vi.mock("../data/tenants");

const overview = [
  { id: "pA", name: "Block A", address: "1 Main", units: 2,
    tenants: [{ id: "t1", name: "Tina", unit: "1A", joined: true }, { id: "t2", name: "Tom", unit: "1B", joined: false }],
    managers: [{ user_id: "m1", name: "Maya", email: "maya@x.test" }], owners: [{ user_id: "o1", name: "Omar", email: null }] },
  { id: "pB", name: "Block B", address: "2 Side", units: 1, tenants: [], managers: [], owners: [] },
];
const show = () => render(<MemoryRouter><Admin /></MemoryRouter>);
beforeEach(() => { vi.mocked(admin.adminOverview).mockResolvedValue(overview); });

test("shows totals and every property with its managers, owner and tenants", async () => {
  show();
  const a = (await screen.findByText("Block A")).closest("li")!;
  expect(within(a).getByText(/Maya/)).toBeInTheDocument();
  expect(within(a).getByText(/Omar/)).toBeInTheDocument();
  expect(within(a).getByText(/Tina/)).toBeInTheDocument();
  expect(within(a).getByText(/2 units/)).toBeInTheDocument();
  expect(screen.getByText("Block B")).toBeInTheDocument();
  expect(screen.getByTestId("stat-properties")).toHaveTextContent("2");
  expect(screen.getByTestId("stat-managers")).toHaveTextContent("1");
  expect(screen.getByTestId("stat-tenants")).toHaveTextContent("2");
});

test("a property with no manager is flagged so the admin can assign one", async () => {
  show();
  const b = (await screen.findByText("Block B")).closest("li")!;
  expect(within(b).getByText(/no manager yet/i)).toBeInTheDocument();
});

test("creating a property calls createProperty and reloads the overview", async () => {
  vi.mocked(props.createProperty).mockResolvedValue("pC");
  show();
  await screen.findByText("Block A");
  await userEvent.type(screen.getByLabelText(/property name/i), "Block C");
  await userEvent.type(screen.getByLabelText(/address/i), "3 Third");
  await userEvent.click(screen.getByRole("button", { name: /create property/i }));
  expect(props.createProperty).toHaveBeenCalledWith("Block C", "3 Third");
  expect(admin.adminOverview).toHaveBeenCalledTimes(2);
});

test("inviting a manager shows the link", async () => {
  vi.mocked(tenants.createInvite).mockResolvedValue("https://x.test/#/invite/abc");
  show();
  const b = (await screen.findByText("Block B")).closest("li")!;
  await userEvent.click(within(b).getByRole("button", { name: /invite manager/i }));
  expect(tenants.createInvite).toHaveBeenCalledWith("pB", "manager");
  expect(await within(b).findByDisplayValue("https://x.test/#/invite/abc")).toBeInTheDocument();
});

test("inviting an owner creates a view-only owner invite", async () => {
  vi.mocked(tenants.createInvite).mockResolvedValue("https://x.test/#/invite/own");
  show();
  const b = (await screen.findByText("Block B")).closest("li")!;
  await userEvent.click(within(b).getByRole("button", { name: /invite owner/i }));
  expect(tenants.createInvite).toHaveBeenCalledWith("pB", "owner");
});

test("someone who is not a super admin sees an access message", async () => {
  vi.mocked(admin.adminOverview).mockRejectedValue(new Error("not allowed"));
  show();
  expect(await screen.findByRole("alert")).toHaveTextContent(/don.t have access/i);
});

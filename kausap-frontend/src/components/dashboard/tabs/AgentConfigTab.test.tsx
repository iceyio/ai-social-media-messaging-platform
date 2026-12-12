import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AgentConfigTab } from "./AgentConfigTab";

const apiFetch = vi.fn();
const toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
let auth = { isStarter: false, currentUser: { role: "OWNER" } };
const agent = {
  name: "Tindera",
  isEnabled: true,
  handoffEnabled: true,
  instructions: "Be nice.",
  language: "en",
  tone: "friendly",
  answerLength: "concise",
};

vi.mock("../../../lib/api", async (orig) => ({
  ...(await orig<typeof import("../../../lib/api")>()),
  apiFetch: (...a: unknown[]) => apiFetch(...a),
}));
vi.mock("../../../lib/queries", () => ({
  useAgent: () => ({ data: agent, isPending: false, isSuccess: true, isError: false }),
  useDocuments: () => ({ data: [], isPending: false, isSuccess: true, isError: false }),
}));
vi.mock("../../../context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("../../../context/ToastContext", () => ({ useToast: () => toast }));
vi.mock("../../../context/ConfirmContext", () => ({ useConfirm: () => vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));

const renderTab = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AgentConfigTab />
    </QueryClientProvider>,
  );

beforeEach(() => {
  auth = { isStarter: false, currentUser: { role: "OWNER" } };
  apiFetch.mockReset();
  Object.values(toast).forEach((f) => f.mockReset());
});
afterEach(cleanup);

describe("AgentConfigTab", () => {
  it("locks the tab for Starter workspaces", () => {
    auth = { isStarter: true, currentUser: { role: "OWNER" } };
    renderTab();
    expect(screen.getByRole("dialog", { name: "AI Agent configuration is locked" })).toBeTruthy();
  });

  it("fills the form from the saved agent", () => {
    renderTab();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect((screen.getByPlaceholderText("AI agent") as HTMLInputElement).value).toBe("Tindera");
  });

  it("saves the edited profile", async () => {
    apiFetch.mockResolvedValue({ ...agent, name: "Aling Nena" });
    renderTab();
    fireEvent.change(screen.getByPlaceholderText("AI agent"), { target: { value: "Aling Nena" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("AI Agent configuration saved."));
    const [endpoint, opts] = apiFetch.mock.calls[0];
    expect(endpoint).toBe("/workspace/agent");
    expect(opts.method).toBe("PUT");
    expect(JSON.parse(opts.body)).toMatchObject({ name: "Aling Nena", instructions: "Be nice.", language: "en" });
  });

  it("imports a website into knowledge", async () => {
    apiFetch.mockResolvedValue({});
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: /Knowledge/ }));
    fireEvent.click(screen.getByRole("button", { name: /Add website/ }));
    fireEvent.change(screen.getByPlaceholderText("https://yourshop.com/menu"), {
      target: { value: " https://shop.example/menu " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Import" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Website imported and indexed."));
    const [endpoint, opts] = apiFetch.mock.calls[0];
    expect(endpoint).toBe("/documents/url");
    expect(JSON.parse(opts.body)).toEqual({ url: "https://shop.example/menu", crawl: false });
    expect(opts.idempotencyKey).toBeTruthy();
  });
});

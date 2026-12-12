import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { AuthPage } from "./AuthPage";
import { ApiError } from "../lib/api";

const apiFetch = vi.fn();
const login = vi.fn();
const navigate = vi.fn();
let search: Record<string, string> = {};

vi.mock("../lib/api", async (orig) => ({ ...(await orig<typeof import("../lib/api")>()), apiFetch: (...a: unknown[]) => apiFetch(...a) }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ login }) }));
vi.mock("../lib/facebookSdk", () => ({ loginWithFacebook: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  useSearch: () => search,
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));

beforeEach(() => {
  search = {};
  apiFetch.mockReset();
  login.mockReset();
  navigate.mockReset();
});
afterEach(cleanup);

const type = (placeholder: string, value: string) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

describe("AuthPage", () => {
  it("logs in with email and goes to the dashboard", async () => {
    apiFetch.mockResolvedValue({ user: { id: "u1" } });
    render(<AuthPage />);
    type("Enter your email", "a@b.co");
    type("Enter your password", "secret123");
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(login).toHaveBeenCalledWith({ id: "u1" }));
    expect(apiFetch).toHaveBeenCalledWith("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "a@b.co", password: "secret123" }),
    });
    expect(navigate).toHaveBeenCalledWith({ to: "/dashboard" });
  });

  it("shows the API error and offers a resend for unverified email", async () => {
    apiFetch.mockRejectedValueOnce(new ApiError("Verify your email first", 403, "EMAIL_NOT_VERIFIED"));
    render(<AuthPage />);
    type("Enter your email", "a@b.co");
    type("Enter your password", "secret123");
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    await screen.findByText("Verify your email first");
    expect(login).not.toHaveBeenCalled();

    apiFetch.mockResolvedValueOnce({});
    fireEvent.click(screen.getByRole("button", { name: "Resend email" }));
    await screen.findByText("If that account needs it, a new verification link is on its way.");
    expect(apiFetch).toHaveBeenLastCalledWith("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email: "a@b.co" }),
    });
  });

  it("blocks signup when passwords do not match", () => {
    search = { mode: "signup" };
    render(<AuthPage />);
    type("Enter your full name", "Ana");
    type("Enter your email", "a@b.co");
    type("Enter your password", "secret123");
    type("Confirm your password", "secret124");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText("Passwords do not match")).toBeTruthy();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("signup that needs verification shows a notice instead of logging in", async () => {
    search = { mode: "signup" };
    apiFetch.mockResolvedValue({ requiresVerification: true, email: "a@b.co" });
    render(<AuthPage />);
    type("Enter your full name", "Ana");
    type("Enter your email", "a@b.co");
    type("Enter your password", "secret123");
    type("Confirm your password", "secret123");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await screen.findByText("We sent a verification link to a@b.co. Open it, then log in.");
    expect(apiFetch.mock.calls[0][0]).toBe("/auth/register");
    expect(login).not.toHaveBeenCalled();
  });
});

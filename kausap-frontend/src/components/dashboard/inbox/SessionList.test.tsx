import { describe, it, expect, vi, afterEach, beforeAll } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SessionList } from "./SessionList";
import { buildRows } from "./inboxUtils";
import type { Session } from "../../../types/api";

// jsdom has no layout; give the scroll container a size so the virtualizer renders rows.
beforeAll(() => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
});
afterEach(cleanup);

const session = (id: string, over: Partial<Session> = {}): Session =>
  ({
    id,
    pageId: "p1",
    psid: `psid-${id}`,
    name: id,
    profilePic: null,
    status: "BOT_ACTIVE",
    lastActivity: "2026-01-01T00:00:00Z",
    page: { pageId: "FB1", pageName: "Shop", platform: "FACEBOOK" },
    messages: [{ text: `hello from ${id}` }],
    ...over,
  }) as Session;

const base = {
  rows: [],
  loading: false,
  error: null,
  onRetry: vi.fn(),
  filtered: false,
  onClearFilters: vi.fn(),
  selectedId: null,
  readMap: {},
  onSelect: vi.fn(),
  hasMore: false,
  loadingMore: false,
  onLoadMore: vi.fn(),
};

describe("SessionList", () => {
  it("shows the empty state, with a clear button only when filtered", () => {
    const { rerender } = render(<SessionList {...base} />);
    expect(screen.getByText("No conversations yet")).toBeTruthy();
    expect(screen.queryByText("Clear filters")).toBeNull();

    const onClearFilters = vi.fn();
    rerender(<SessionList {...base} filtered onClearFilters={onClearFilters} />);
    fireEvent.click(screen.getByText("Clear filters"));
    expect(onClearFilters).toHaveBeenCalled();
  });

  it("shows the error state with retry", () => {
    const onRetry = vi.fn();
    render(<SessionList {...base} error={new Error("boom")} onRetry={onRetry} />);
    expect(screen.getByText("Could not load conversations")).toBeTruthy();
    fireEvent.click(screen.getByText("Try again"));
    expect(onRetry).toHaveBeenCalled();
  });

  it("renders page headers and rows, and selects a row on click", () => {
    const onSelect = vi.fn();
    render(<SessionList {...base} rows={buildRows([session("ana"), session("ben")])} onSelect={onSelect} />);
    expect(screen.getByText("Shop (2)")).toBeTruthy();
    expect(screen.getByText("hello from ben")).toBeTruthy();
    fireEvent.click(screen.getByText("ana"));
    expect(onSelect).toHaveBeenCalledWith("ana");
  });

  it("loads more when the end of the list is in view", () => {
    const onLoadMore = vi.fn();
    render(<SessionList {...base} rows={buildRows([session("ana")])} hasMore onLoadMore={onLoadMore} />);
    expect(onLoadMore).toHaveBeenCalled();
  });
});

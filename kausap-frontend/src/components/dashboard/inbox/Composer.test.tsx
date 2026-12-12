import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Composer } from "./Composer";

const toastError = vi.fn();
vi.mock("../../../context/ToastContext", () => ({ useToast: () => ({ error: toastError }) }));

afterEach(cleanup);

describe("Composer", () => {
  it("sends trimmed text and clears the input", () => {
    const onSend = vi.fn();
    render(<Composer onSend={onSend} />);
    const input = screen.getByPlaceholderText("Enter a message...") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "  hi there  " } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(onSend).toHaveBeenCalledWith({ text: "hi there", image: null });
    expect(input.value).toBe("");
  });

  it("does not send blank text", () => {
    const onSend = vi.fn();
    render(<Composer onSend={onSend} />);
    fireEvent.change(screen.getByPlaceholderText("Enter a message..."), { target: { value: "   " } });
    const send = screen.getByRole("button", { name: "Send message" }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.submit(send.closest("form")!);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("rejects a non-image attachment", () => {
    render(<Composer onSend={vi.fn()} />);
    const file = new File(["x"], "notes.txt", { type: "text/plain" });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    expect(toastError).toHaveBeenCalledWith("Please select an image file.");
    expect(screen.queryByAltText("Selected attachment")).toBeNull();
  });
});

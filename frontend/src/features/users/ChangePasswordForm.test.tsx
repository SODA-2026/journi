import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { changeMyPassword } from "./UserFetch";
import { ApiError } from "../../api/ApiClient";

vi.mock("./UserFetch", () => ({ changeMyPassword: vi.fn() }));
beforeEach(() => { vi.mocked(changeMyPassword).mockResolvedValue(undefined); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function show(next = "new-password", confirmation = next) {
    render(<MemoryRouter><ChangePasswordForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Nuvarande lösenord"), { target: { value: "old-password" } });
    fireEvent.change(screen.getByLabelText("Nytt lösenord"), { target: { value: next } });
    fireEvent.change(screen.getByLabelText("Bekräfta nytt lösenord"), { target: { value: confirmation } });
    return screen.getByRole("button", { name: "Spara lösenord" });
}

it("clears all passwords after success and retains the recovery link", async () => {
    fireEvent.click(show());
    expect(await screen.findByRole("status")).toHaveTextContent("Ditt lösenord har ändrats.");
    expect(changeMyPassword).toHaveBeenCalledExactlyOnceWith({ currentPassword: "old-password", newPassword: "new-password", confirmPassword: "new-password" });
    for (const label of ["Nuvarande lösenord", "Nytt lösenord", "Bekräfta nytt lösenord"]) {
        expect(screen.getByLabelText(label)).toHaveValue("");
    }
    expect(screen.getByRole("link", { name: "Glömt lösenord?" })).toHaveAttribute("href", "/forgot-password");
});

it("rejects mismatched confirmation without calling the backend", () => {
    fireEvent.click(show("new-password", "different-password"));
    expect(screen.getByRole("alert")).toHaveTextContent("Lösenorden matchar inte.");
    expect(changeMyPassword).not.toHaveBeenCalled();
});

it("rejects reuse of the current password", () => {
    fireEvent.click(show("old-password"));
    expect(screen.getByRole("alert")).toHaveTextContent("måste skilja sig");
    expect(changeMyPassword).not.toHaveBeenCalled();
});

it("blocks duplicate submissions while pending and shows the backend error", async () => {
    let reject!: (error: Error) => void;
    vi.mocked(changeMyPassword).mockImplementation(() => new Promise((_, fail) => { reject = fail; }));
    fireEvent.click(show());
    expect(screen.getByRole("button", { name: "Sparar…" })).toBeDisabled();
    fireEvent.submit(screen.getByRole("form", { name: "Ändra lösenord" }));
    expect(changeMyPassword).toHaveBeenCalledOnce();
    await act(async () => { reject(new ApiError(400, "Det nuvarande lösenordet är felaktigt.")); });
    expect(await screen.findByRole("alert")).toHaveTextContent("Det nuvarande lösenordet är felaktigt.");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Spara lösenord" })).toBeEnabled();
});

it("toggles all three passwords together without submitting or changing their values", () => {
    show();
    const current = screen.getByLabelText("Nuvarande lösenord");
    const next = screen.getByLabelText("Nytt lösenord");
    expect(current).toHaveAttribute("type", "password");
    const toggles = screen.getAllByRole("button", { name: "Visa lösenord" });
    expect(toggles).toHaveLength(3);
    fireEvent.click(toggles[0]);
    expect(current).toHaveAttribute("type", "text");
    expect(current).toHaveValue("old-password");
    expect(next).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Bekräfta nytt lösenord")).toHaveAttribute("type", "text");
    fireEvent.click(screen.getAllByRole("button", { name: "Dölj lösenord" })[1]);
    expect(current).toHaveAttribute("type", "password");
    expect(changeMyPassword).not.toHaveBeenCalled();
});

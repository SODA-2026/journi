import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { ApiError } from "../../api/ApiClient";
import { ForgotPasswordPage } from "./ForgotPasswordPage";
import { ResetPasswordPage } from "./ResetPasswordPage";
import { requestPasswordReset, resetPassword } from "./PasswordResetApi";

vi.mock("./PasswordResetApi", () => ({ requestPasswordReset: vi.fn(), resetPassword: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it("requests a link and shows an account-neutral confirmation", async () => {
    vi.mocked(requestPasswordReset).mockResolvedValue(undefined);
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("E-post"), { target: { value: "user@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Skicka återställningslänk" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Om kontot finns");
    expect(requestPasswordReset).toHaveBeenCalledWith("user@example.com");
});

function renderReset(path = "/reset-password?token=secret") {
    render(<MemoryRouter initialEntries={[path]}><ResetPasswordPage /></MemoryRouter>);
}

function fillPasswords(password = "password123", confirmation = password) {
    fireEvent.change(screen.getByLabelText("Nytt lösenord"), { target: { value: password } });
    fireEvent.change(screen.getByLabelText("Bekräfta lösenord"), { target: { value: confirmation } });
    fireEvent.click(screen.getByRole("button", { name: "Spara nytt lösenord" }));
}

it("does not submit mismatched passwords", async () => {
    renderReset();
    fillPasswords("password123", "different123");
    expect(await screen.findByRole("alert")).toHaveTextContent("matchar inte");
    expect(resetPassword).not.toHaveBeenCalled();
});

it("changes the password using the link token and offers normal login", async () => {
    vi.mocked(resetPassword).mockResolvedValue(undefined);
    renderReset();
    fillPasswords();
    expect(await screen.findByRole("status")).toHaveTextContent("Ditt lösenord har ändrats");
    expect(resetPassword).toHaveBeenCalledWith("secret", "password123");
    expect(screen.getByRole("link", { name: "Logga in" })).toHaveAttribute("href", "/login");
});

it("offers a new link for an expired or consumed token", async () => {
    vi.mocked(resetPassword).mockRejectedValue(new ApiError(400, "Invalid token"));
    renderReset();
    fillPasswords();
    expect(await screen.findByRole("alert")).toHaveTextContent("ogiltig eller har gått ut");
    expect(screen.getByRole("link", { name: "Begär en ny länk" })).toHaveAttribute("href", "/forgot-password");
});

it("does not show a password form without a token", () => {
    renderReset("/reset-password");
    expect(screen.getByRole("alert")).toHaveTextContent("ogiltig");
    expect(screen.queryByLabelText("Nytt lösenord")).not.toBeInTheDocument();
});

import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { HomePage } from "../pages/HomePage";
import { AuthModal } from "./AuthModal";
import { PublicLayout } from "./layout/PublicLayout";

vi.mock("../context/AuthContext", () => ({
    useAuth: () => ({ user: null, logout: vi.fn() }),
}));

afterEach(cleanup);

function renderPublicHome() {
    render(
        <MemoryRouter initialEntries={["/"]}>
            <Routes>
                <Route element={<PublicLayout />}>
                    <Route path="/" element={<HomePage />} />
                </Route>
                <Route path="/explore" element={<p>Explore page</p>} />
            </Routes>
        </MemoryRouter>,
    );
}

it("opens the login modal and switches to account creation", () => {
    renderPublicHome();

    fireEvent.click(screen.getByRole("button", { name: "Logga in" }));
    let dialog = screen.getByRole("dialog", { name: "Logga in" });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveClass("bg-transparent");
    expect(dialog.style.backgroundImage).not.toBe("");
    expect(dialog).toHaveStyle({ backgroundSize: "cover" });
    expect(within(dialog).getByText("Ditt nästa äventyr väntar.")).toHaveClass("text-[#1d4237]");
    expect(within(dialog).getByLabelText("E-post")).toHaveClass("text-[#1d4237]");

    fireEvent.click(within(dialog).getByRole("button", { name: "Skapa konto" }));
    dialog = screen.getByRole("dialog", { name: "Skapa konto" });
    expect(within(dialog).getByLabelText("Namn")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Namn")).toHaveClass("text-[#1d4237]");
});

it("opens account creation from the navigation and closes on Escape", () => {
    renderPublicHome();

    fireEvent.click(screen.getByRole("button", { name: "Skapa konto" }));
    expect(screen.getByRole("dialog", { name: "Skapa konto" })).toBeInTheDocument();
    expect(document.body).toHaveStyle({ overflow: "hidden" });

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body).not.toHaveStyle({ overflow: "hidden" });
});

it("uses the app card color for the auth modal outside the home page", () => {
    render(
        <MemoryRouter initialEntries={["/login"]}>
            <AuthModal mode="login" onClose={vi.fn()} onModeChange={vi.fn()} />
        </MemoryRouter>,
    );

    const dialog = screen.getByRole("dialog", { name: "Logga in" });
    expect(dialog.style.backgroundImage).toBe("");
    expect(dialog.style.backgroundColor).toBe("var(--color-card)");
});

it("opens the login modal from both explore actions when logged out", () => {
    renderPublicHome();

    fireEvent.click(screen.getByRole("button", { name: "Utforska" }));
    expect(screen.getByRole("dialog", { name: "Logga in" })).toBeInTheDocument();

    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Stäng" }));
    fireEvent.click(screen.getByRole("link", { name: "Utforska fler destinationer" }));
    expect(screen.getByRole("dialog", { name: "Logga in" })).toBeInTheDocument();
});

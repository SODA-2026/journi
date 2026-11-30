import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, ApiError } from "../../api/ApiClient";
import { AuthProvider } from "../../context/AuthContext";
import { ProfilePage } from "../../pages/ProfilePage";
import { Sidebar } from "../../shared/layout/Sidebar";
import { UserAvatar } from "../../shared/components/UserAvatar";

vi.mock("../../api/ApiClient", async () => {
    const actual = await vi.importActual<typeof import("../../api/ApiClient")>("../../api/ApiClient");
    return { ...actual, api: vi.fn() };
});

const currentUser = { id: 42, name: "Olena", email: "olena@example.com", profileImage: null };

beforeEach(() => {
    vi.mocked(api).mockResolvedValue(currentUser);
});
afterEach(() => { cleanup(); vi.resetAllMocks(); });

async function renderProfile() {
    render(
        <MemoryRouter>
            <AuthProvider>
                <Sidebar collapsed={false} />
                <ProfilePage />
            </AuthProvider>
        </MemoryRouter>,
    );
    await screen.findByRole("button", { name: "Redigera namn" });
}

it("saves only editable fields and updates the sidebar without logging in again", async () => {
    await renderProfile();
    expect(screen.getByText(currentUser.email)).toBeInTheDocument();
    expect(screen.queryByLabelText("E-post")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Redigera namn" }));
    vi.mocked(api).mockResolvedValue({ ...currentUser, name: "Elena", profileImage: "https://example.com/avatar.png" });
    fireEvent.change(screen.getByLabelText("Namn"), { target: { value: " Elena " } });
    fireEvent.click(screen.getByRole("button", { name: "Spara namn" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Ditt namn har uppdaterats");
    expect(api).toHaveBeenLastCalledWith("/api/auth/me", {
        method: "PUT",
        body: JSON.stringify({ name: "Elena" }),
    });
    expect(screen.getByRole("link", { name: "Min profil" })).toHaveTextContent("Elena");
    expect(screen.getByRole("heading", { name: "Elena" })).toBeInTheDocument();
});

it("keeps entered values and the current profile when saving fails", async () => {
    await renderProfile();
    fireEvent.click(screen.getByRole("button", { name: "Redigera namn" }));
    vi.mocked(api).mockRejectedValue(new ApiError(500, "Failure"));
    fireEvent.change(screen.getByLabelText("Namn"), { target: { value: "Elena" } });
    fireEvent.click(screen.getByRole("button", { name: "Spara namn" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Kunde inte spara namnet");
    expect(screen.getByLabelText("Namn")).toHaveValue("Elena");
    expect(screen.getByRole("link", { name: "Min profil" })).toHaveTextContent("Olena");
});

it("cancels unsaved changes without making an update request", async () => {
    await renderProfile();
    fireEvent.click(screen.getByRole("button", { name: "Redigera namn" }));
    fireEvent.change(screen.getByLabelText("Namn"), { target: { value: "Elena" } });
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
    expect(screen.queryByLabelText("Namn")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Olena" })).toBeInTheDocument();
    expect(api).toHaveBeenCalledTimes(1);
});

it("blocks duplicate saves while a request is pending", async () => {
    await renderProfile();
    fireEvent.click(screen.getByRole("button", { name: "Redigera namn" }));
    let finish: (value: typeof currentUser) => void = () => {};
    vi.mocked(api).mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const save = screen.getByRole("button", { name: "Spara namn" });
    fireEvent.click(save);
    fireEvent.click(save);
    expect(screen.getByRole("button", { name: "Spara namn" })).toBeDisabled();
    expect(api).toHaveBeenCalledTimes(2);
    finish(currentUser);
    await waitFor(() => expect(screen.getByRole("button", { name: "Redigera namn" })).toBeEnabled());
});

it("falls back for a broken image and tries a new URL after it changes", () => {
    const { rerender } = render(<UserAvatar imageUrl="https://example.com/broken.png" name="Olena" />);
    fireEvent.error(screen.getByRole("img", { name: "Olena" }));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    rerender(<UserAvatar imageUrl="https://example.com/new.png" name="Olena" />);
    expect(screen.getByRole("img", { name: "Olena" })).toHaveAttribute("src", "https://example.com/new.png");
});

it("uploads a selected image and updates the saved avatar without a URL field", async () => {
    await renderProfile();
    expect(screen.queryByLabelText("Länk till profilbild")).not.toBeInTheDocument();
    const photo = new File(["image-content"], "avatar.png", { type: "image/png" });
    vi.mocked(api).mockResolvedValue({ ...currentUser, profileImage: "/api/profile-images/updated.png" });
    fireEvent.change(screen.getByLabelText("Välj profilbild"), { target: { files: [photo] } });
    expect(await screen.findByRole("status")).toHaveTextContent("Din profilbild har uppdaterats");
    const call = vi.mocked(api).mock.calls.at(-1)!;
    expect(call[0]).toBe("/api/users/me/photo");
    expect((call[1]?.body as FormData).get("photo")).toBe(photo);
    expect(screen.getAllByRole("img", { name: "Olena" })[0]).toHaveAttribute("src", "http://localhost:8080/api/profile-images/updated.png");
});

it("rejects unsupported files before starting an upload", async () => {
    await renderProfile();
    fireEvent.change(screen.getByLabelText("Välj profilbild"), {
        target: { files: [new File(["svg"], "avatar.svg", { type: "image/svg+xml" })] },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("JPG- eller PNG-bild");
    expect(api).toHaveBeenCalledTimes(1);
});

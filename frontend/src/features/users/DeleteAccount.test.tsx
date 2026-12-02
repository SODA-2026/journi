import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "../../api/ApiClient";
import { DeleteAccount } from "./DeleteAccount";
import { deleteMyAccount, getAccountDeletionPreview } from "./UserFetch";

const { clearSession } = vi.hoisted(() => ({ clearSession: vi.fn() }));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ clearSession }) }));
vi.mock("./UserFetch", () => ({ deleteMyAccount: vi.fn(), getAccountDeletionPreview: vi.fn() }));
const preview = {
    snapshot: "current-snapshot", emailAvailable: true,
    trips: [
        { tripId: 1, title: "Personal trip", owned: true, ownerless: false, otherParticipants: 0 },
        { tripId: 2, title: "Shared trip", owned: true, ownerless: false, otherParticipants: 2 },
        { tripId: 3, title: "Other trip", owned: false, ownerless: false, otherParticipants: 1 },
        { tripId: 4, title: "Ownerless trip", owned: false, ownerless: true, otherParticipants: 0 },
    ],
};
beforeEach(() => {
    vi.mocked(getAccountDeletionPreview).mockResolvedValue(preview);
    vi.mocked(deleteMyAccount).mockResolvedValue(undefined);
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function show(onCancel = vi.fn()) {
    render(<MemoryRouter initialEntries={["/profile"]}>
        <Routes>
            <Route path="/profile" element={<DeleteAccount onCancel={onCancel} />} />
            <Route path="/" element={<p>Home page</p>} />
        </Routes>
    </MemoryRouter>);
    return onCancel;
}
function next() { fireEvent.click(screen.getByRole("button", { name: "Fortsätt" })); }

it("defaults shared trips to keep, previews messages and deletes once after password confirmation", async () => {
    show();
    const keep = await screen.findByRole("radio", { name: /Behåll för deltagarna/ });
    expect(keep).toBeChecked();
    fireEvent.change(screen.getByLabelText("Personligt meddelande, valfritt"), { target: { value: "Keep planning!" } });
    expect(screen.getByText(/Ownerless trip — tas bort/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Avskedsmeddelande, valfritt"), { target: { value: "Goodbye" } });
    next();
    expect(screen.getByText("Meddelande: Keep planning!")).toBeInTheDocument();
    expect(deleteMyAccount).not.toHaveBeenCalled();
    for (const trip of preview.trips) expect(screen.getByText(trip.title)).toBeInTheDocument();
    expect(screen.getByText("Steg 2 av 2: Sammanfattning och bekräftelse")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Bekräfta med ditt lösenord"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Ta bort mitt konto permanent" }));
    await screen.findByText("Home page");
    expect(deleteMyAccount).toHaveBeenCalledExactlyOnceWith({
        password: "password123", snapshot: "current-snapshot",
        trips: [{ tripId: 2, action: "KEEP", message: "Keep planning!" }], farewell: "Goodbye",
    });
    expect(clearSession).toHaveBeenCalledOnce();
});

it("cancels without sending a deletion request", async () => {
    const cancel = show();
    await screen.findByRole("radio", { name: /Behåll för deltagarna/ });
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
    expect(cancel).toHaveBeenCalledOnce();
    expect(deleteMyAccount).not.toHaveBeenCalled();
});

it("requires a fresh preview after the backend reports changed trips", async () => {
    vi.mocked(deleteMyAccount).mockRejectedValue(new ApiError(409, "Dina resor har ändrats"));
    show();
    await screen.findByRole("radio", { name: /Behåll för deltagarna/ });
    next();
    fireEvent.change(screen.getByLabelText("Bekräfta med ditt lösenord"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Ta bort mitt konto permanent" }));
    await screen.findByRole("alert");
    expect(clearSession).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Ta bort mitt konto permanent" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Uppdatera sammanfattningen" }));
    await waitFor(() => expect(getAccountDeletionPreview).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole("radio", { name: /Behåll för deltagarna/ })).toBeChecked();
});

it("warns when email is disabled and limits farewell messages", async () => {
    vi.mocked(getAccountDeletionPreview).mockResolvedValue({ ...preview, emailAvailable: false });
    show();
    await screen.findByText(/E-post är inte tillgänglig/);
    expect(screen.getByLabelText("Personligt meddelande, valfritt")).toHaveAttribute("maxlength", "500");
});

it("shows the owned trip again at confirmation and hides the empty participant section", async () => {
    vi.mocked(getAccountDeletionPreview).mockResolvedValue({ ...preview, trips: [preview.trips[1]] });
    show();
    await screen.findByRole("radio", { name: /Behåll för deltagarna/ });
    expect(screen.queryByText("Resor du deltar i")).not.toBeInTheDocument();
    next();
    expect(screen.getByText("Shared trip")).toBeInTheDocument();
    expect(screen.getByText("Bevaras för 2 deltagare utan ägare.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ta bort mitt konto permanent" })).toBeDisabled();
});

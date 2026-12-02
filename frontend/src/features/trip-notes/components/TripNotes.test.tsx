import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getTripNotes, updateTripNote } from "../TripNoteApi";
import type { TripNote } from "../tripNotes";
import { TripNotes } from "./TripNotes";

vi.mock("../TripNoteApi", () => ({
    getTripNotes: vi.fn(),
    createTripNote: vi.fn(),
    updateTripNote: vi.fn(),
    deleteTripNote: vi.fn(),
}));

const auth = vi.hoisted(() => ({ user: { id: 1 } }));
vi.mock("../../../context/AuthContext", () => ({ useAuth: () => auth }));

const note: TripNote = {
    id: 5,
    content: "Old note",
    createdAt: "2026-11-01T10:00:00Z",
    authorId: 1,
    authorName: "Sam",
};

beforeEach(() => {
    auth.user.id = 1;
    vi.mocked(getTripNotes).mockResolvedValue([note]);
});

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    vi.restoreAllMocks();
});

it("edits an owned note inline and replaces it in the list", async () => {
    vi.mocked(updateTripNote).mockResolvedValue({ ...note, content: "New note" });
    render(<TripNotes tripId={10} tripOwnerId={7} />);

    fireEvent.click(await screen.findByRole("button", { name: "Redigera" }));
    fireEvent.change(screen.getByLabelText("Redigera anteckning"), {
        target: { value: "New note" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));

    await waitFor(() =>
        expect(updateTripNote).toHaveBeenCalledWith(10, 5, { content: "New note" }),
    );
    expect(await screen.findByText("New note")).toBeInTheDocument();
    expect(screen.queryByText("Old note")).not.toBeInTheDocument();
});

it("does not offer editing on another author's note to a member", async () => {
    auth.user.id = 2;
    render(<TripNotes tripId={10} tripOwnerId={7} />);

    await screen.findByText("Old note");

    expect(screen.queryByRole("button", { name: "Redigera" })).not.toBeInTheDocument();
});

it("does not let the trip owner edit another author's note", async () => {
    auth.user.id = 7;
    render(<TripNotes tripId={10} tripOwnerId={7} />);

    await screen.findByText("Old note");

    expect(screen.queryByRole("button", { name: "Redigera" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ta bort" })).toBeInTheDocument();
});

it("shows an error and keeps the draft when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(updateTripNote).mockRejectedValue(new Error("boom"));
    render(<TripNotes tripId={10} tripOwnerId={7} />);

    fireEvent.click(await screen.findByRole("button", { name: "Redigera" }));
    fireEvent.change(screen.getByLabelText("Redigera anteckning"), {
        target: { value: "New note" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));

    expect(await screen.findByText("Kunde inte spara anteckningen")).toBeInTheDocument();
    expect(screen.getByLabelText("Redigera anteckning")).toHaveValue("New note");
});

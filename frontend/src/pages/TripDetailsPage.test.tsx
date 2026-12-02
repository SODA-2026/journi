import { getActivities } from "../features/activities/ActivitiesApi";
import { getPlacesByCityId } from "../features/places/PlacesApi";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "../api/ApiClient";
import { getSentInvitations, inviteUser } from "../features/invitations/InvitationApi";
import { getTripInfo, deleteTripDestination } from "../features/trips/TripFetch";
import { TripDetailsPage } from "./TripDetailsPage";
import { createTripNote, deleteTripNote, getTripNotes } from "../features/trip-notes/TripNoteApi";
import { getTripMembers, removeTripMember } from "../features/trip-members/TripMemberApi";

vi.mock("../features/trip-members/TripMemberApi", () => ({ getTripMembers: vi.fn(), removeTripMember: vi.fn() }));

vi.mock("../features/invitations/InvitationApi", () => ({
    getSentInvitations: vi.fn(),
    inviteUser: vi.fn(),
}));
vi.mock("../features/trips/TripFetch", () => ({
    getTripInfo: vi.fn(),
    deleteTripDestination: vi.fn(),
}));
vi.mock("../features/trips/TripHistoryApi", () => ({ getTripHistory: vi.fn() }));
vi.mock("../features/trip-notes/TripNoteApi", () => ({
    createTripNote: vi.fn(), deleteTripNote: vi.fn(), getTripNotes: vi.fn(),
}));
import { getTripHistory } from "../features/trips/TripHistoryApi";
import type { HistoryEvent, HistoryPage } from "../features/trips/TripHistoryApi";
function history(content: HistoryEvent[]): HistoryPage {
    return { content, page: 0, size: 5, hasNext: false };
}
const auth = vi.hoisted(() => ({ user: { id: 1 } }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => auth }));

const trip = {
    id: 10,
    title: "First trip",
    ownerId: 1,
    ownerName: "Trip owner",
    destinations: [],
    startDate: "2026-12-01",
    endDate: "2026-12-05",
    createdAt: "2026-11-01",
};

vi.mock("../features/activities/ActivitiesApi", () => ({
    getActivities: vi.fn(),
    createActivity: vi.fn(),
    updateActivity: vi.fn(),
    deleteActivity: vi.fn(),
}));

vi.mock("../features/places/PlacesApi", () => ({
    getPlacesByCityId: vi.fn(),
}));

beforeEach(() => {
    vi.mocked(getActivities).mockResolvedValue([]);
    vi.mocked(getPlacesByCityId).mockResolvedValue([]);
    vi.mocked(getTripMembers).mockResolvedValue({ members: [], participantCount: 0 });
    vi.mocked(getTripNotes).mockResolvedValue([]);
    vi.mocked(getTripHistory).mockResolvedValue(history([]));
    auth.user.id = 1;
    vi.mocked(getSentInvitations).mockResolvedValue([]);
});

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    vi.restoreAllMocks();
});

function renderTripRoute() {
    render(
        <MemoryRouter initialEntries={["/trips/10"]}>
            <Link to="/trips/20">Next trip</Link>
            <Routes>
                <Route path="/trips/:id" element={<TripDetailsPage />} />
            </Routes>
        </MemoryRouter>,
    );
}

it("hides the previous trip and invitation form while the next trip loads", async () => {
    vi.mocked(getTripInfo).mockResolvedValueOnce(trip).mockReturnValueOnce(new Promise(() => {}));
    renderTripRoute();
    await screen.findByRole("heading", { name: trip.title });
    expect(screen.getByRole("button", { name: "Skicka inbjudan" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lämna resan" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Next trip" }));

    expect(screen.getByText("Laddar resa...")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: trip.title })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skicka inbjudan" })).not.toBeInTheDocument();
});

it("shows the leave button to an invited participant", async () => {
    auth.user.id = 2;
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    renderTripRoute();
    expect(await screen.findByRole("button", { name: "Lämna resan" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Skicka inbjudan" })).not.toBeInTheDocument();
});

it("removes a confirmed destination from the trip", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(getTripInfo).mockResolvedValue({
        ...trip,
        destinations: [{ id: 20, city: "Malmö", country: "Sweden", cityId: 5 }],
    });
    vi.mocked(deleteTripDestination).mockResolvedValue(undefined);
    renderTripRoute();

    fireEvent.click(await screen.findByRole("button", { name: "Ta bort Malmö" }));

    expect(await screen.findByText("Inga destinationer är tillagda ännu")).toBeInTheDocument();
    expect(deleteTripDestination).toHaveBeenCalledWith(10, 20);
});

it("shows departures to remaining participants and refreshes on returning to the tab", async () => {
    auth.user.id = 3;
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(getTripHistory)
        .mockResolvedValueOnce(history([]))
        .mockResolvedValueOnce(history([{ id: 1, entityName: "Olena", createdAt: "2026-11-22T20:00:00Z",
            entityType: "MEMBER", eventType: "MEMBER_LEFT", actorId: 1, actorName: "Olena", entityId: 1 }]));
    renderTripRoute();
    expect(await screen.findByText("Inga händelser ännu.")).toBeInTheDocument();
    fireEvent(window, new Event("focus"));
    expect(await screen.findByText("Olena har lämnat resan.")).toBeInTheDocument();
    expect(getTripHistory).toHaveBeenLastCalledWith(10, "ALL", 0, 5);
});

it("shows the actor's name to other participants", async () => {
    auth.user.id = 3;
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(getTripHistory).mockResolvedValue(history([{ id: 1, entityName: "Sam", createdAt: "2026-11-22T20:00:00Z",
        entityType: "MEMBER", eventType: "MEMBER_REMOVED", actorId: 1, actorName: "Olena", entityId: 2 }]));
    renderTripRoute();
    expect(await screen.findByText("Olena tog bort Sam från resan.")).toBeInTheDocument();
    expect(screen.queryByText("Du tog bort Sam från resan.")).not.toBeInTheDocument();
});

it("addresses a newly joined participant as Du", async () => {
    auth.user.id = 2;
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(getTripHistory).mockResolvedValue(history([{ id: 1, entityName: "Sam", createdAt: "2026-11-22T20:00:00Z",
        entityType: "MEMBER", eventType: "MEMBER_JOINED", actorId: 2, actorName: "Sam", entityId: 2 }]));
    renderTripRoute();
    expect(await screen.findByText("Du gick med i resan.")).toBeInTheDocument();
});

it("shows who joined to the owner and other participants", async () => {
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(getTripHistory).mockResolvedValue(history([{ id: 1, entityName: "Sam", createdAt: "2026-11-22T20:00:00Z",
        entityType: "MEMBER", eventType: "MEMBER_JOINED", actorId: 2, actorName: "Sam", entityId: 2 }]));
    renderTripRoute();
    expect(await screen.findByText("Sam gick med i resan.")).toBeInTheDocument();
    expect(screen.queryByText("Du gick med i resan.")).not.toBeInTheDocument();
});

it.each([1, null])("shows the roster to a participant without removal controls when owner is %s", async (ownerId) => {
    auth.user.id = 2;
    vi.mocked(getTripInfo).mockResolvedValue({ ...trip, ownerId });
    const participants = [
        { tripId: 10, userId: 2, name: "Anna Andersson" },
        { tripId: 10, userId: 3, name: "Sam" },
    ];
    if (ownerId !== null) participants.unshift({ tripId: 10, userId: ownerId, name: "Trip owner" });
    vi.mocked(getTripMembers).mockResolvedValue({
        members: participants, participantCount: participants.length,
    });

    renderTripRoute();

    expect(await screen.findByText("Sam")).toBeInTheDocument();
    expect(screen.getByText("Anna Andersson (du)")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: ownerId === null ? "Deltagare (2)" : "Deltagare (3)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ta bort Sam" })).not.toBeInTheDocument();
});

it("refreshes history after removal and addresses the owner as Du", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    const owner = { tripId: 10, userId: 1, name: "Trip owner" };
    vi.mocked(getTripMembers)
        .mockResolvedValueOnce({
            members: [owner, { tripId: 10, userId: 2, name: "Sam" }],
            participantCount: 2,
        })
        .mockResolvedValueOnce({ members: [owner], participantCount: 1 });
    vi.mocked(removeTripMember).mockResolvedValue(undefined);
    vi.mocked(getTripHistory).mockResolvedValueOnce(history([]))
        .mockResolvedValue(history([{ id: 1, entityName: "Sam", createdAt: "2026-11-22T20:00:00Z",
            entityType: "MEMBER", eventType: "MEMBER_REMOVED", actorId: 1, actorName: "Olena", entityId: 2 }]));
    renderTripRoute();
    await screen.findByText("Inga händelser ännu.");
    fireEvent.click(await screen.findByRole("button", { name: "Ta bort Sam" }));
    expect(await screen.findByText("Du tog bort Sam från resan.")).toBeInTheDocument();
    expect(removeTripMember).toHaveBeenCalledWith(10, 2);
    expect(await screen.findByRole("heading", { name: "Deltagare (1)" })).toBeInTheDocument();
    expect(getTripInfo).toHaveBeenCalledTimes(1);
});

it("clears the previous trip error on navigation", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.mocked(getTripInfo)
        .mockRejectedValueOnce(new ApiError(403, "Forbidden"))
        .mockResolvedValueOnce({ ...trip, id: 20, title: "Second trip" });
    renderTripRoute();
    await screen.findByText("Du har inte tillgång till resan");

    fireEvent.click(screen.getByRole("link", { name: "Next trip" }));

    expect(await screen.findByRole("heading", { name: "Second trip" })).toBeInTheDocument();
    expect(screen.queryByText("Du har inte tillgång till resan")).not.toBeInTheDocument();
});

it("shows only this trip's invitees and refreshes the list after sending", async () => {
    const anotherTrip = {
        id: 1,
        tripId: 20,
        tripTitle: "Another trip",
        inviteeEmail: "other@example.com",
        participating: false,
        status: "PENDING" as const,
    };
    const sent = {
        id: 2,
        tripId: trip.id,
        tripTitle: trip.title,
        inviteeEmail: "guest@example.com",
        participating: false,
        status: "PENDING" as const,
    };
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(getSentInvitations)
        .mockResolvedValueOnce([anotherTrip])
        .mockResolvedValueOnce([sent, anotherTrip]);
    vi.mocked(inviteUser).mockResolvedValue({
        ...sent,
        inviterName: "Trip owner",
        destinations: [],
        startDate: trip.startDate,
        endDate: trip.endDate,
    });

    renderTripRoute();
    expect(await screen.findByText("Inga inbjudningar till den här resan än.")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: /E-postadress/ }), {
        target: { value: sent.inviteeEmail },
    });
    fireEvent.click(screen.getByRole("button", { name: "Skicka inbjudan" }));

    expect(await screen.findByText("Till guest@example.com")).toBeInTheDocument();
    expect(screen.getByText("Väntar på svar")).toBeInTheDocument();
    expect(screen.queryByText("Till other@example.com")).not.toBeInTheDocument();
});

const testNote = { id: 8, content: "Packlista", createdAt: "2026-11-22T20:00:00Z", authorId: 1, authorName: "Owner" };
const noteEvent: HistoryEvent = {
    id: 8, eventType: "NOTE_CREATED", entityType: "NOTE", entityId: 8,
    entityName: "Anteckning", actorId: 1, actorName: "Owner", createdAt: testNote.createdAt,
};

it("refreshes history immediately after creating a note", async () => {
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(createTripNote).mockResolvedValue(testNote);
    vi.mocked(getTripHistory).mockResolvedValueOnce(history([])).mockResolvedValue(history([noteEvent]));
    renderTripRoute();
    await screen.findByText("Inga händelser ännu.");
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till anteckning" }));
    fireEvent.change(screen.getByLabelText("Ny anteckning"), { target: { value: testNote.content } });
    fireEvent.click(screen.getByRole("button", { name: "Spara anteckning" }));
    expect(await screen.findByText("Du skapade en anteckning.")).toBeInTheDocument();
});

it("refreshes history immediately after deleting a note", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(getTripNotes).mockResolvedValue([testNote]);
    vi.mocked(deleteTripNote).mockResolvedValue(undefined);
    vi.mocked(getTripHistory).mockResolvedValueOnce(history([noteEvent]))
        .mockResolvedValue(history([{ ...noteEvent, id: 9, eventType: "NOTE_DELETED" }]));
    renderTripRoute();
    await screen.findByText("Du skapade en anteckning.");
    fireEvent.click(await screen.findByRole("button", { name: "Ta bort" }));
    expect(await screen.findByText("Du tog bort en anteckning.")).toBeInTheDocument();
});

it("does not refresh history after a failed note creation", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getTripInfo).mockResolvedValue(trip);
    vi.mocked(createTripNote).mockRejectedValue(new Error("Failed"));
    renderTripRoute();
    await screen.findByText("Inga händelser ännu.");
    const requestCount = vi.mocked(getTripHistory).mock.calls.length;
    fireEvent.click(await screen.findByRole("button", { name: "Lägg till anteckning" }));
    fireEvent.change(screen.getByLabelText("Ny anteckning"), { target: { value: testNote.content } });
    fireEvent.click(screen.getByRole("button", { name: "Spara anteckning" }));
    expect(await screen.findByText("Kunde inte spara anteckningen")).toBeInTheDocument();
    expect(getTripHistory).toHaveBeenCalledTimes(requestCount);
});

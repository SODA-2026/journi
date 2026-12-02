import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ActivityResponse } from "../ActivitiesTypes";
import { ActivityList } from "./ActivityList";

const destinations = [{ id: 11, label: "Malmö" }];

const activity: ActivityResponse = {
    id: 100,
    tripDestinationId: 11,
    name: "Fika",
    activityDate: "2027-06-03",
    startTime: "10:00:00",
    description: "Kaffe",
    status: "PLANNED",
    createdById: 1,
    createdByName: "Olena",
};

function renderList(onUpdate = vi.fn(), onDelete = vi.fn()) {
    render(
        <ActivityList
            activities={[activity]}
            destinations={destinations}
            tripStartDate="2027-05-17"
            tripEndDate="2027-07-17"
            onUpdate={onUpdate}
            onDelete={onDelete}
        />,
    );
    return { onUpdate, onDelete };
}

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

it("edits an activity inline and submits the four editable fields", async () => {
    const { onUpdate } = renderList();
    onUpdate.mockResolvedValue(undefined);

    fireEvent.click(screen.getByRole("button", { name: "Redigera" }));
    expect(screen.getByLabelText("Tid")).toHaveValue("10:00");

    fireEvent.change(screen.getByLabelText("Namn"), { target: { value: "Lunch" } });
    fireEvent.change(screen.getByLabelText("Tid"), { target: { value: "12:30" } });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));

    await waitFor(() =>
        expect(onUpdate).toHaveBeenCalledWith(100, {
            name: "Lunch",
            activityDate: "2027-06-03",
            startTime: "12:30",
            description: "Kaffe",
        }),
    );
});

it("cancels editing without calling the API", () => {
    const { onUpdate } = renderList();

    fireEvent.click(screen.getByRole("button", { name: "Redigera" }));
    fireEvent.change(screen.getByLabelText("Namn"), { target: { value: "Ändrat" } });
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));

    expect(onUpdate).not.toHaveBeenCalled();
    expect(screen.getByText("Fika")).toBeInTheDocument();
});

it("deletes an activity after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { onDelete } = renderList();
    onDelete.mockResolvedValue(undefined);

    fireEvent.click(screen.getByRole("button", { name: "Ta bort" }));

    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(100));
});

it("does not delete when confirmation is cancelled", () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const { onDelete } = renderList();

    fireEvent.click(screen.getByRole("button", { name: "Ta bort" }));

    expect(onDelete).not.toHaveBeenCalled();
});

it("groups activities without a date under 'Utan datum'", () => {
    render(
        <ActivityList
            activities={[
                activity,
                { ...activity, id: 101, name: "Spontan", activityDate: null },
            ]}
            destinations={destinations}
            tripStartDate="2027-05-17"
            tripEndDate="2027-07-17"
            onUpdate={vi.fn()}
            onDelete={vi.fn()}
        />,
    );

    expect(screen.getByRole("heading", { name: "Utan datum" })).toBeInTheDocument();
    expect(screen.getByText("Spontan")).toBeInTheDocument();
});

it("shows a clear error when editing to a date outside the trip", async () => {
    const { onUpdate } = renderList();

    fireEvent.click(screen.getByRole("button", { name: "Redigera" }));
    fireEvent.change(screen.getByLabelText("Datum"), {
        target: { value: "2027-08-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Spara" }));

    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent("Datumet ligger utanför resan");
    expect(error).toHaveTextContent("17 maj 2027");
    expect(onUpdate).not.toHaveBeenCalled();
});

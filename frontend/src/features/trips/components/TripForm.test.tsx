import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TripForm } from "./TripForm";
import { MemoryRouter } from "react-router";
import { createTrip } from "../TripFetch";
import { getCities, getCountries } from "../../destinations/DestinationApi";
import { getCityById } from "../../explore/ExploreApi";

vi.mock("../TripFetch", () => ({ createTrip: vi.fn() }));
vi.mock("../../destinations/DestinationApi", () => ({ getCities: vi.fn(), getCountries: vi.fn() }));
vi.mock("../../explore/ExploreApi", () => ({ getCityById: vi.fn() }));
beforeEach(() => {
    vi.mocked(getCountries).mockResolvedValue([{ countryId: 1, name: "Italien" }]);
    vi.mocked(getCities).mockResolvedValue([{ id: 11, countryId: 1, name: "Rom" }, { id: 12, countryId: 1, name: "Florens" }]);
    vi.mocked(createTrip).mockResolvedValue({ id: 42, title: "Italienresa" });
    vi.mocked(getCityById).mockResolvedValue({ id: 12, countryId: 1, name: "Florens", shortDescription: "En stad i Toscana." });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

async function selectItaly() {
    const country = screen.getByLabelText("Land");
    fireEvent.keyDown(country, { key: "ArrowDown" });
    fireEvent.click(await within(screen.getByRole("dialog", { name: "Välj land" })).findByRole("button", { name: "Italien" }));
}

async function addCity(name: string) {
    await selectItaly();
    fireEvent.click(screen.getByLabelText("Stad"));
    fireEvent.click(await screen.findByRole("button", { name }));
    fireEvent.click(screen.getByRole("button", { name: "Lägg till destination" }));
}

it("creates the trip with destinations in the chosen order and resets the form", async () => {
    render(<MemoryRouter><TripForm /></MemoryRouter>);
    expect(screen.getByRole("button", { name: "Lägg till destination" })).toBeDisabled();
    await addCity("Rom");
    await addCity("Florens");
    fireEvent.click(screen.getByRole("button", { name: "Flytta Florens uppåt" }));
    const items = within(screen.getByRole("list", { name: "Resplan" })).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Florens, Italien");
    expect(items[1]).toHaveTextContent("Rom, Italien");
    fireEvent.change(screen.getByLabelText("Titel"), { target: { value: "  Italienresa  " } });
    const start = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const end = new Date(Date.now() + 35 * 86400000).toISOString().slice(0, 10);
    fireEvent.change(screen.getByLabelText("Startdatum"), { target: { value: start } });
    fireEvent.change(screen.getByLabelText("Slutdatum"), { target: { value: end } });
    fireEvent.click(screen.getByRole("button", { name: "Skapa resa" }));
    expect(await screen.findByText('Resan "Italienresa" har skapats.')).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Öppna resan" })).toHaveAttribute("href", "/trips/42");
    expect(createTrip).toHaveBeenCalledOnce();
    expect(vi.mocked(createTrip).mock.calls[0][0]).toMatchObject({ title: "Italienresa", startDate: start, endDate: end, destinations: [{ cityId: 12 }, { cityId: 11 }] });
    expect(screen.getByLabelText("Titel")).toHaveValue("");
    expect(screen.queryByRole("list", { name: "Resplan" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Stad")).toBeDisabled();
});

it("supports drag reordering and removing a destination", async () => {
    render(<MemoryRouter><TripForm /></MemoryRouter>);
    await addCity("Rom");
    await addCity("Florens");
    let rows = within(screen.getByRole("list", { name: "Resplan" })).getAllByRole("listitem");
    fireEvent.drop(rows[0], { dataTransfer: { getData: () => "12" } });
    rows = within(screen.getByRole("list", { name: "Resplan" })).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Florens, Italien");
    fireEvent.click(screen.getByRole("button", { name: "Ta bort Florens" }));
    expect(within(screen.getByRole("list", { name: "Resplan" })).getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Flytta Rom uppåt" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Flytta Rom nedåt" })).toBeDisabled();
    expect(createTrip).not.toHaveBeenCalled();
});

it("keeps field errors associated with the inputs and does not send an invalid trip", () => {
    render(<MemoryRouter><TripForm /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Skapa resa" }));
    for (const label of ["Titel", "Startdatum", "Slutdatum"]) {
        expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByLabelText(label)).toHaveAccessibleDescription();
    }
    expect(createTrip).not.toHaveBeenCalled();
});

it("selects the explored city and preserves the trip draft when returning", async () => {
    render(<MemoryRouter><TripForm /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("Titel"), { target: { value: "Min resa" } });
    await addCity("Rom");
    await screen.findByRole("heading", { name: "Din resrutt" });
    await selectItaly();
    fireEvent.click(screen.getByLabelText("Stad"));
    const city = await screen.findByRole("button", { name: "Florens" });
    expect(screen.getByRole("button", { name: "Utforska Florens" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lägg till destination" })).toBeDisabled();
    fireEvent.keyDown(city, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Välj stad" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Stad")).toHaveFocus();

    fireEvent.click(screen.getByLabelText("Stad"));
    fireEvent.click(await screen.findByRole("button", { name: "Utforska Florens" }));
    expect(screen.getByLabelText("Stad")).toHaveTextContent("Florens");
    const addDestination = screen.getByRole("button", { name: "Lägg till destination" });
    expect(addDestination).toBeEnabled();

    const preview = screen.getByRole("region", { name: "Utforska resmål" });
    expect(await within(preview).findByRole("heading", { name: "Florens" })).toBeInTheDocument();
    expect(within(preview).getByText("En stad i Toscana.")).toBeInTheDocument();
    expect(getCityById).toHaveBeenCalledWith(12);
    expect(screen.queryByRole("heading", { name: "Din resrutt" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Titel")).toHaveValue("Min resa");
    expect(screen.getByRole("list", { name: "Resplan" })).toHaveTextContent("Rom, Italien");

    fireEvent.click(within(preview).getByRole("button", { name: "Tillbaka till kartan" }));
    expect(await screen.findByRole("heading", { name: "Din resrutt" })).toBeInTheDocument();
    expect(screen.getByLabelText("Stad")).toHaveFocus();
    expect(screen.getByLabelText("Stad")).toHaveTextContent("Florens");
    fireEvent.click(addDestination);
    const itinerary = screen.getByRole("list", { name: "Resplan" });
    expect(itinerary).toHaveTextContent("Florens, Italien");

    const savedCity = within(itinerary).getByRole("button", { name: "Florens" });
    fireEvent.click(savedCity);
    const savedCityPreview = screen.getByRole("region", { name: "Utforska resmål" });
    expect(await within(savedCityPreview).findByRole("heading", { name: "Florens" })).toBeInTheDocument();
    fireEvent.click(within(savedCityPreview).getByRole("button", { name: "Tillbaka till kartan" }));
    expect(savedCity).toHaveFocus();
});

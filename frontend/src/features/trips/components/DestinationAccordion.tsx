import { useEffect, useCallback, useState, useRef, useId } from "react";
import type { ActivityResponse, UpdateActivityRequest } from "../../activities/ActivitiesTypes";
import { getActivities, deleteActivity, updateActivity } from "../../activities/ActivitiesApi";
import { ActivityForm } from "../../activities/components/ActivityForm";
import { ActivityList } from "../../activities/components/ActivityList";
import PlaceSuggestions from "../../places/components/PlaceSuggestions";
import type { DestinationOption, TripDestination } from "../trips";

/**
 * One destination as a collapsible card inside the trip-details page.
 *
 * Closed: shows the destination number, city/country, activity count, move
 *        up/down/remove controls, and a chevron.
 * Open:   shows that destination's activities (date-grouped, inline editable),
 *         an add-activity form scoped to this destination, and place
 *         suggestions for the city.
 *
 * Activity fetching is lazy: the first time the card opens, activities are
 * loaded from the server and then cached for the lifetime of the card.
 */
interface DestinationAccordionProps {
    tripId: number;
    destination: TripDestination;
    allDestinations: DestinationOption[];
    tripStartDate: string;
    tripEndDate: string;
    index: number;
    total: number;
    isRemoving: boolean;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onRemove: (destinationId: number, city: string) => void;
}

function headingFor(activities: ActivityResponse[]): string {
    if (activities.length === 0) return "Klicka för att öppna";
    if (activities.length === 1) return "1 aktivitet";
    return `${activities.length} aktiviteter`;
}

export function DestinationAccordion({
    tripId,
    destination,
    allDestinations,
    tripStartDate,
    tripEndDate,
    index,
    total,
    isRemoving,
    onMoveUp,
    onMoveDown,
    onRemove,
}: DestinationAccordionProps) {
    const [open, setOpen] = useState(false);
    const [activities, setActivities] = useState<ActivityResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const loadedRef = useRef(false);
    const panelId = useId();

    const refreshActivities = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const acts = await getActivities(tripId, destination.id);
            setActivities(acts);
        } catch (err) {
            console.error("Failed to load activities for", destination.city, err);
            setError("Kunde inte hämta aktiviteter");
        } finally {
            setLoading(false);
        }
    }, [tripId, destination.id]);

    // Lazy-load the first time this card opens.
    useEffect(() => {
        if (!open) return;
        if (loadedRef.current) return;
        loadedRef.current = true;
        refreshActivities().catch(console.error);
    }, [open, refreshActivities]);

    const handleUpdate = async (id: number, data: UpdateActivityRequest) => {
        await updateActivity(id, data);
        await refreshActivities();
    };

    const handleDelete = async (id: number) => {
        await deleteActivity(id);
        await refreshActivities();
    };

    return (
        <div className="rounded-xl border border-line/15 bg-card">
            {/* ---- header (always visible) ---- */}
            <div className="flex items-stretch gap-2 px-3 py-2">
                <button
                    type="button"
                    onClick={() => setOpen((prev) => !prev)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    disabled={isRemoving}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 text-left hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky/30 text-sm font-semibold text-ink">
                        {index + 1}
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate">
                            <span className="font-medium text-ink">{destination.city}</span>
                            <span className="text-muted/70">, {destination.country}</span>
                        </span>
                        <span className="block text-sm text-muted/70">
                            {headingFor(activities)}
                        </span>
                    </span>

                    <svg
                        className={`ml-auto h-5 w-5 shrink-0 text-muted/70 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        onClick={onMoveUp}
                        disabled={index === 0 || isRemoving}
                        aria-label={`Flytta ${destination.city} uppåt`}
                        className="h-8 w-8 rounded-lg border border-line/25 text-ink transition hover:border-primary hover:bg-sky/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        🠉
                    </button>
                    <button
                        type="button"
                        onClick={onMoveDown}
                        disabled={index === total - 1 || isRemoving}
                        aria-label={`Flytta ${destination.city} nedåt`}
                        className="h-8 w-8 rounded-lg border border-line/25 text-ink transition hover:border-primary hover:bg-sky/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        🠋
                    </button>
                    <button
                        type="button"
                        onClick={() => onRemove(destination.id, destination.city)}
                        disabled={isRemoving}
                        aria-label={`Ta bort ${destination.city}`}
                        className="h-8 rounded-lg border border-red-300 px-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Ta bort
                    </button>
                </div>
            </div>

            {/* ---- panel (only when open) ---- */}
            {open && (
                <div id={panelId} className="border-t border-line/15 bg-card p-4 sm:p-5">
                    {error && (
                        <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    <h2 className="mb-3 text-lg font-bold text-ink">Aktiviteter</h2>

                    {loading && activities.length === 0 ? (
                        <p className="text-sm text-muted/70">Laddar aktiviteter...</p>
                    ) : activities.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-line/25 px-4 py-6 text-center text-sm text-muted/70">
                            Inga aktiviteter för {destination.city} än.
                        </p>
                    ) : (
                        <ActivityList
                            activities={activities}
                            destinations={allDestinations}
                            tripStartDate={tripStartDate}
                            tripEndDate={tripEndDate}
                            onUpdate={handleUpdate}
                            onDelete={handleDelete}
                        />
                    )}

                    <div className="mt-5">
                        {isFormOpen ? (
                            <ActivityForm
                                tripId={tripId}
                                destinations={allDestinations}
                                tripStartDate={tripStartDate}
                                tripEndDate={tripEndDate}
                                defaultDestinationId={destination.id}
                                onCreated={() => refreshActivities()}
                                onCancel={() => setIsFormOpen(false)}
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() => setIsFormOpen(true)}
                                className="rounded-lg border border-primary px-4 py-2 text-sm font-medium text-ink transition hover:bg-primary/10"
                            >
                                Lägg till aktivitet
                            </button>
                        )}
                    </div>

                    <PlaceSuggestions
                        cityId={destination.cityId}
                        cityName={destination.city}
                        tripId={tripId}
                        onActivityAdded={() => refreshActivities()}
                    />
                </div>
            )}
        </div>
    );
}

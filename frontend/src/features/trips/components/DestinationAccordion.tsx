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
    onChanged?: () => void;
    refreshVersion: number;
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
    onChanged,
    refreshVersion,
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
            loadedRef.current = true;
        } catch (err) {
            loadedRef.current = false;
            console.error("Failed to load activities for", destination.city, err);
            setError("Kunde inte hämta aktiviteter");
        } finally {
            setLoading(false);
        }
    }, [tripId, destination.id]);

    // Lazy-load the first time this card opens.
    useEffect(() => {
        if (!open && !loadedRef.current) return;
        void refreshActivities();
    }, [open, refreshVersion, refreshActivities]);

    const handleUpdate = async (id: number, data: UpdateActivityRequest) => {
        await updateActivity(id, data);
        onChanged?.();
    };

    const handleDelete = async (id: number) => {
        await deleteActivity(id);
        onChanged?.();
    };

    return (
        <div className="rounded-xl paper-panel">
            {/* ---- header (always visible) ---- */}
            <div className="flex items-stretch gap-2 px-3 py-2">
                <button
                    type="button"
                    onClick={() => setOpen((prev) => !prev)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    disabled={isRemoving}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 text-left hover:bg-[#f7ecd6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4526]/40 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f0e2c4] text-sm font-semibold text-[#3b2d1a]">
                        {index + 1}
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate">
                            <span className="font-medium text-[#3b2d1a]">{destination.city}</span>
                            <span className="text-[#77613f]">, {destination.country}</span>
                        </span>
                        <span className="block text-sm text-[#77613f]">
                            {headingFor(activities)}
                        </span>
                    </span>

                    <svg
                        className={`ml-auto h-5 w-5 shrink-0 text-[#77613f] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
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
                        className="h-8 w-8 rounded-lg border border-[#c9b28a] text-[#3b2d1a] transition hover:border-[#a9771f] hover:bg-[#f0e2c4] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        🠉
                    </button>
                    <button
                        type="button"
                        onClick={onMoveDown}
                        disabled={index === total - 1 || isRemoving}
                        aria-label={`Flytta ${destination.city} nedåt`}
                        className="h-8 w-8 rounded-lg border border-[#c9b28a] text-[#3b2d1a] transition hover:border-[#a9771f] hover:bg-[#f0e2c4] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        🠋
                    </button>
                    <button
                        type="button"
                        onClick={() => onRemove(destination.id, destination.city)}
                        disabled={isRemoving}
                        aria-label={`Ta bort ${destination.city}`}
                        className="h-8 rounded-lg border border-red-300 px-2.5 text-sm font-medium text-[#8a2f1f] transition hover:bg-[#f7e3da] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Ta bort
                    </button>
                </div>
            </div>

            {/* ---- panel (only when open) ---- */}
            {open && (
                <div id={panelId} className="border-t border-[#d8c49e] bg-[#faf1dd] p-4 sm:p-5">
                    {error && (
                        <p role="alert" className="mb-4 rounded-lg border border-[#d9a892] bg-[#f7e3da] px-4 py-3 text-sm text-[#8a2f1f]">
                            {error}
                        </p>
                    )}

                    <h2 className="mb-3 text-lg font-bold text-[#3b2d1a]">Aktiviteter</h2>

                    {loading && activities.length === 0 ? (
                        <p className="text-sm text-[#3b2d1a]/70">Laddar aktiviteter...</p>
                    ) : activities.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-[#c9b28a] px-4 py-6 text-center text-sm text-[#77613f]">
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
                                onCreated={async () => {
                                    onChanged?.();
                                }}
                                onCancel={() => setIsFormOpen(false)}
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() => setIsFormOpen(true)}
                                className="rounded-lg border border-[#6b4526] px-4 py-2 text-sm font-medium text-[#6b4526] transition hover:bg-[#6b4526]/10"
                            >
                                Lägg till aktivitet
                            </button>
                        )}
                    </div>

                    <PlaceSuggestions
                        cityId={destination.cityId}
                        cityName={destination.city}
                        tripId={tripId}
                        onActivityAdded={async () => {
                            onChanged?.();
                        }}
                    />
                </div>
            )}
        </div>
    );
}

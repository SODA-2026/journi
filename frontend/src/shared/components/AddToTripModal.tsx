import { getMyTrips } from "../../features/trips/TripFetch";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { TripSummary } from "../../features/trips/trips";

type AddToTripModalProps = {
    isOpen: boolean;
    itemId: number,
    itemName: string;
    itemType: "city" | "place";
    onClose: () => void;
    onAdd: (
        tripId: number,
        itemId: number
    ) => Promise<void>;
};

export function AddToTripModal({
    isOpen,
    itemId,
    itemType,
    onClose,
    onAdd,
}: AddToTripModalProps) {
    const [trips, setTrips] = useState<TripSummary[]>([]);
    const [selectedTripId, setSelectedTripId] = useState<number>();
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        getMyTrips()
            .then(setTrips)
            .catch(console.error);
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#2e1d13]/60 p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-to-trip-title"
                className="paper-panel-strong w-full max-w-md rounded-2xl p-6"
            >
                <h2 id="add-to-trip-title" className="text-2xl font-bold text-[#3b2d1a]">
                    Lägg till {itemType === "city" ? "stad" : "plats"} i resa
                </h2>
                <span className="gold-rule mb-5 mt-3 block" aria-hidden="true" />

                {trips.length === 0 ? (
                    <div className="space-y-4">
                        <p>Du har inga resor ännu.</p>

                        <Link to="/trips/new" className="btn-primary">
                            Skapa resa
                        </Link>
                    </div>
                ) : (
                    <div>
                        <label className="mb-2 block font-semibold text-[#77613f]">
                            Välj resa:
                        </label>

                        <select
                        value={selectedTripId ?? ""}
                        onChange={(e) =>
                            setSelectedTripId(Number(e.target.value))
                        }
                        className="field">
                            <option value="">
                                Välj en resa
                            </option>
                            {trips.map((trip) => (
                                <option
                                    key={trip.tripId}
                                    value={trip.tripId}
                                >
                                    {trip.title}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            disabled={!selectedTripId || isLoading}
                            className="btn-primary mt-4 w-full disabled:opacity-50"
                            onClick={async () => {
                                if (!selectedTripId) return;

                                try {
                                    setIsLoading(true);

                                    await onAdd(selectedTripId, itemId);

                                    setSuccess(true);

                                    setTimeout(() => {
                                        setSuccess(false);
                                        onClose();
                                    }, 1500);

                                } catch (error) {
                                    console.error(error);
                                } finally {
                                    setIsLoading(false);
                                }
                            }}
                        >
                            {isLoading ? "Lägger till..." : "Lägg till i plan"}
                        </button>

                        {success && (
                            <p className="mt-3 text-sm font-semibold text-[#2f6b4f]">
                                Har lagts till i resan.
                            </p>
                        )}
                    </div>
                )}

                <button
                    onClick={onClose}
                    className="btn-outline mt-4 w-full"
                >
                    Stäng
                </button>

                {/* Innehållet kommer här */}
            </div>
        </div>
    );
}
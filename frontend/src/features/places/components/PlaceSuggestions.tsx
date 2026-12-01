import { useEffect, useState } from "react";
import type { Places } from "../PlacesTypes";
import { getPlacesByCityId } from "../PlacesApi";
import PlaceCard from "./PlaceCard";

interface PlaceSuggestionsProps {
    cityId?: number | null;
    cityName: string;
    tripId: number;
    onActivityAdded: () => Promise<void>;
}

export default function PlaceSuggestions({ cityId, cityName, tripId, onActivityAdded }: PlaceSuggestionsProps) {
    const [places, setPlaces] = useState<Places[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!cityId) {
            setPlaces([]);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);

        getPlacesByCityId(cityId)
            .then((data) => {
                if (!cancelled) setPlaces(data);
            })
            .catch(() => {
                if (!cancelled)
                    setError("Kunde inte hämta förslag. Försök igen.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return() => {
            cancelled = true
        }
    }, [cityId]);

    return(
        <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-[#1d4237]">
                    Platser i {cityName}
                </h3>
                {places.length > 0 && (
                    <span className="text-xs text-[#526c62]">
                        {places.length} förslag
                    </span>
                )}
            </div>

            {!cityId && (
                <p className="rounded-lg border border-dashed border-[#9fb0aa] px-4 py-4 text-sm text-[#526c62]">
                    Välj en destination för att se förslag.
                </p>
            )}
            {cityId && loading && (
                <p className="text-sm text-[#526c62]">Hämtar förslag...</p>
            )}
            {cityId && error && (
                <p role="alert" className="text-sm text-red-700">
                    {error}
                </p>
            )}
            {cityId && !loading && !error && places.length === 0 && (
                <p className="rounded-lg border border-dashed border-[#9fb0aa] px-4 py-4 text-sm text-[#526c62]">
                    Inga förslag hittades för den här destinationen ännu.
                </p>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
                {places.map((place) => (
                    <PlaceCard key={place.placeId} place={place} tripId={tripId} onActivityAdded={onActivityAdded}></PlaceCard>
                ))}
            </div>
        </section>
    )
}

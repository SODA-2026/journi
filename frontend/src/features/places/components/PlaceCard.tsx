import type { Places, PlaceCategory } from "../PlacesTypes";
import { addTripPlaceActivity } from "../../trips/TripFetch";

const CATEGORY_LABELS: Record<PlaceCategory, string> = {
    TOURIST_ATTRACTION: 'Sevärdhet',
    FOOD: 'Mat',
    BAR: 'Bar',
    FAMILY: 'Familj',
    SPORT: 'Sport',
}

interface PlaceCardProps {
    place: Places;
    tripId: number;
    onActivityAdded: () => Promise<void>;
}

export default function PlaceCard({place, tripId, onActivityAdded}: PlaceCardProps ) {

    const handleAddPlace = async () => {
            await addTripPlaceActivity(
                tripId,
                place.placeId,
            );

            await onActivityAdded();
            console.log("Aktivitet Skapad");
    }

    return(
        <div className="flex items-start gap-2 rounded-lg border border-line/15 bg-card p-3">
            <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{place.name}</p>
                <span className="mt-0.5 inline-block rounded-full bg-sky/30 px-2 py-0.5 text-xs font-medium text-muted/70">
                    {CATEGORY_LABELS[place.category] ?? place.category}
                </span>
                {place.shortDescription && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted/70">
                        {place.shortDescription}
                    </p>
                )}
            </div>

            <button
                type="button"
                onClick={handleAddPlace}
                aria-label={`Lägg till ${place.name} som aktivitet`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary text-lg leading-none text-ink transition hover:bg-primary hover:text-white"
            >
                +
            </button>
        </div>
    )

}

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
        <div className="flex items-start gap-2 rounded-lg paper-panel p-3">
            <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-[#3b2d1a]">{place.name}</p>
                <span className="mt-0.5 inline-block rounded-full bg-[#f0e2c4] px-2 py-0.5 text-xs font-medium text-[#77613f]">
                    {CATEGORY_LABELS[place.category] ?? place.category}
                </span>
                {place.shortDescription && (
                    <p className="mt-1 line-clamp-2 text-xs text-[#77613f]">
                        {place.shortDescription}
                    </p>
                )}
            </div>

            <button
                type="button"
                onClick={handleAddPlace}
                aria-label={`Lägg till ${place.name} som aktivitet`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#6b4526] text-lg leading-none text-[#6b4526] transition hover:bg-[#6b4526] hover:text-white"
            >
                +
            </button>
        </div>
    )

}

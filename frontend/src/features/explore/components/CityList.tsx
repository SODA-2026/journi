import { useEffect, useState } from "react";
import type { City } from "../../destinations/destination";
import { getAllCities } from "../ExploreApi";
import { cityCover } from "../cityCovers";
import { AddToTripModal } from "../../../shared/components/AddToTripModal";
import { addTripDestination } from "../../trips/TripFetch";
import { getTripInfo } from "../../trips/TripFetch";
import { Link } from "react-router";
import compass from "../../../images/icons/kompassikon.png";

type CityListProps = {
    countryNames: Record<number, string>;
};

export function CityList({ countryNames }: CityListProps) {
    const [cities, setCities] = useState<City[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [selectedCity, setSelectedCity] = useState<City | null>(null);

    const handleAddCity = async (
        tripId: number,
        cityId: number
    ): Promise<void> => {
        const trip = await getTripInfo(tripId);

        await addTripDestination(tripId, cityId, trip.destinations.length);
    };

    useEffect(() => {
        let cancelled = false;

        getAllCities()
            .then((data) => {
                if (!cancelled) setCities(data);
            })
            .catch((err) => {
                console.error(err);
                if (!cancelled) setError("Kunde inte hämta städer");
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    if (isLoading) {
        return <p className="text-lg text-[#3b2d1a]/70">Laddar städer...</p>;
    }

    if (error) {
        return (
            <div className="rounded-xl border border-[#d9a892] bg-[#f7e3da] px-6 py-5">
                <p className="text-[#8a2f1f]">{error}</p>
            </div>
        );
    }

    if (cities.length === 0) {
        return (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-[#c9b28a] bg-[#faf1dd]/50 px-6 py-10 text-center">
                <img src={compass} alt="" aria-hidden="true" className="h-14 w-14 opacity-60" />
                <p className="text-lg text-[#3b2d1a]">
                    Det finns inga tillagda städer än
                </p>
            </div>
        );
    }

    return (
        <div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cities.map((city) => {
                    const countryName = countryNames[city.countryId];

                    return (
                        <li
                            key={city.id}
                            className="overflow-hidden rounded-xl paper-panel"
                        >
                            <img
                                src={cityCover(city, countryName)}
                                alt={`${city.name}${
                                    countryName ? `, ${countryName}` : ""
                                }`}
                                loading="lazy"
                                className="h-40 w-full object-cover"
                                onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                }}
                            />
                            <div className="px-6 py-5">
                                <h3 className="text-lg font-semibold text-[#3b2d1a]">
                                    {city.name}
                                </h3>
                                {countryName && (
                                    <p className="text-sm text-[#3b2d1a]/70">
                                        {countryName}
                                    </p>
                                )}
                                <p>{city.shortDescription}</p>
                                <div className="mt-4 flex flex-wrap gap-3">
                                    <button
                                        onClick={() => {
                                            setSelectedCity(city);
                                            setShowModal(true);
                                        }}
                                        className="btn-primary h-10"
                                    >
                                        Lägg till i resa
                                    </button>
                                    <Link
                                        to={`/cities/${city.id}`}
                                        className="btn-outline h-10"
                                    >
                                        Visa mer
                                        <span className="sr-only">
                                            {" "}
                                            om {city.name}
                                        </span>
                                    </Link>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
            {selectedCity && (
                <AddToTripModal
                    isOpen={showModal}
                    itemId={selectedCity.id}
                    itemName={selectedCity.name}
                    itemType="city"
                    onClose={() => setShowModal(false)}
                    onAdd={handleAddCity}
                />
            )}
        </div>
    );
}

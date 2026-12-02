import { useEffect, useState } from "react";
import type { TripSummary } from "../trips";
import { getMyTrips } from "../TripFetch";
import { Link } from "react-router";
import { formatDate } from "../../../shared/formatDate";
import { DeleteTripButton } from "./DeleteTripButton";
import { useAuth } from "../../../context/AuthContext";
import compass from "../../../images/icons/kompassikon.png";

export function TripList() {
    const { user } = useAuth();
    const [trips, setTrips] = useState<TripSummary[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getMyTrips()
            .then((data) => setTrips(data))
            .catch((err) => {
                console.error(err);
                setError("Kunde inte hämta dina resor");
            })
            .finally(() => setIsLoading(false));
    }, []);

    function handleTripDeleted(tripId: number) {
        setTrips((current) => current.filter((trip) => trip.tripId !== tripId));
    }

    if (isLoading) {
        return <p className="text-lg text-[#3b2d1a]/70">Laddar resor...</p>;
    }

    if (error) {
        return (
            <div className="rounded-xl border border-[#d9a892] bg-[#f7e3da] px-6 py-5">
                <p className="text-[#8a2f1f]">{error}</p>
            </div>
        );
    }

    if (trips.length === 0) {
        return (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-[#c9b28a] bg-[#faf1dd]/50 px-6 py-10 text-center">
                <img src={compass} alt="" aria-hidden="true" className="h-14 w-14 opacity-60" />
                <p className="text-lg text-[#3b2d1a]">
                    Du har inga sparade resor än
                </p>

                <Link to="/trips/new" className="btn-primary text-lg">
                    Skapa din första resa
                </Link>
            </div>
        );
    }

    const ownedTrips = trips.filter((trip) => trip.ownerId === user?.id);
    const invitedTrips = trips.filter((trip) => trip.ownerId !== user?.id);

    function renderTrips(items: TripSummary[], isOwner: boolean) {
        return (
            <ul className="flex flex-col gap-3">
                {items.map((trip) => (
                    <li
                        key={trip.tripId}
                        className="relative flex items-center justify-between gap-4 rounded-xl border border-[#c9b28a] bg-[#faf1dd] px-6 py-5 transition hover:border-[#a9771f]"
                    >
                        <div>
                            <Link
                                to={`/trips/${trip.tripId}`}
                                className="text-lg font-semibold text-[#3b2d1a] after:absolute after:inset-0"
                            >
                                {trip.title}
                            </Link>
                            <p className="mt-1 text-sm font-medium text-[#6b4526]">
                                {isOwner
                                    ? "Du är skapare"
                                    : "Du är inbjuden deltagare"}
                            </p>
                            <p className="text-sm text-[#3b2d1a]/70">
                                {trip.ownerId === null ? "Resan saknar ägare" : `Skapare: ${trip.ownerName}`}
                            </p>
                            <p className="text-sm text-[#3b2d1a]/70">
                                Avresa {formatDate(trip.startDate)} · Skapad {formatDate(trip.createdAt)}
                            </p>
                            <p className="text-sm text-[#3b2d1a]/70">Deltagare ({trip.participantCount})</p>
                        </div>

                        {isOwner && (
                            <div className="relative z-10">
                                <DeleteTripButton
                                    tripId={trip.tripId}
                                    title={trip.title}
                                    onDeleted={handleTripDeleted}
                                />
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <h2 className="flex items-center gap-3 text-2xl font-bold text-[#3b2d1a]">
                <img src={compass} alt="" aria-hidden="true" className="h-9 w-9" />
                Mina resor
            </h2>
            {ownedTrips.length > 0 && renderTrips(ownedTrips, true)}
            {invitedTrips.length > 0 && (
                <section aria-labelledby="invited-trips-heading">
                    <h3 id="invited-trips-heading" className="mb-3 text-xl font-bold text-[#3b2d1a]">
                        Resor du deltar i
                    </h3>
                    {renderTrips(invitedTrips, false)}
                </section>
            )}
        </div>
    );
}

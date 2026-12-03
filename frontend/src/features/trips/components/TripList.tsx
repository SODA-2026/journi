import { useEffect, useState } from "react";
import { CalendarDays, UserRound } from "lucide-react";
import type { TripSummary } from "../trips";
import { getMyTrips } from "../TripFetch";
import { Link } from "react-router";
import { formatDate } from "../../../shared/formatDate";
import { DeleteTripButton } from "./DeleteTripButton";
import { LeaveTripButton } from "./LeaveTripButton";
import { useAuth } from "../../../context/AuthContext";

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
        return <p className="text-lg text-[#1d4237]/70">Laddar resor...</p>;
    }

    if (error) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-5">
                <p className="text-red-700">{error}</p>
            </div>
        );
    }

    if (trips.length === 0) {
        return (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-[#9fb0aa] px-6 py-10 text-center">
                <p className="text-lg text-[#1d4237]">
                    Du har inga sparade resor än
                </p>

                <Link
                    to="/trips/new"
                    className="rounded-lg bg-[#235e4f] px-6 py-3 text-lg text-white hover:bg-[#1d4237]"
                >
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
                        className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-3xl border border-[#e1e5de] bg-white px-5 py-3 shadow-sm transition hover:border-[#9fb0aa] sm:px-8 sm:py-4"
                    >
                        <div className="min-w-0">
                            <Link
                                to={`/trips/${trip.tripId}`}
                                className="block break-words text-2xl font-semibold text-[#235e4f] after:absolute after:inset-0 sm:text-3xl"
                            >
                                {trip.title}
                            </Link>
                            <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-lg text-[#626262]">
                                <p className="flex items-center gap-3">
                                    <CalendarDays size={21} aria-hidden="true" className="shrink-0" />
                                    <span>
                                        {formatDate(trip.startDate)}
                                        {trip.endDate && ` – ${formatDate(trip.endDate)}`}
                                    </span>
                                </p>
                                <p className="flex items-center gap-3">
                                    <UserRound size={21} aria-hidden="true" className="shrink-0" />
                                    <span>{trip.participantCount}</span>
                                </p>
                            </div>
                        </div>

                        <div className="relative z-10 flex shrink-0 flex-col items-end gap-3">
                            {isOwner && (
                                <DeleteTripButton
                                    tripId={trip.tripId}
                                    title={trip.title}
                                    onDeleted={handleTripDeleted}
                                />
                            )}
                            {!isOwner && (
                                <LeaveTripButton
                                    tripId={trip.tripId}
                                    ownerless={trip.ownerId === null}
                                    onLeft={() => handleTripDeleted(trip.tripId)}
                                    compact
                                />
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {ownedTrips.length > 0 && renderTrips(ownedTrips, true)}
            {invitedTrips.length > 0 && (
                <section aria-labelledby="invited-trips-heading">
                    <h3 id="invited-trips-heading" className="mb-3 text-xl font-bold text-[#1d4237]">
                        Resor du deltar i
                    </h3>
                    {renderTrips(invitedTrips, false)}
                </section>
            )}
        </div>
    );
}

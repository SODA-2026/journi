import { useEffect, useState } from "react";
import type { TripSummary } from "../trips";
import { getMyTrips } from "../TripFetch";
import { Link } from "react-router";
import { formatDate } from "../../../shared/formatDate";
import { DeleteTripButton } from "./DeleteTripButton";
import { useAuth } from "../../../context/AuthContext";
import compass from "../../../images/icons/kompassikon.png";

/* Splits a departure date into the parts of the stamped block. */
function splitDate(isoString: string) {
    const date = new Date(isoString);
    return {
        day: date.toLocaleDateString("sv-SE", { day: "numeric" }),
        month: date.toLocaleDateString("sv-SE", { month: "long" }),
        year: date.toLocaleDateString("sv-SE", { year: "numeric" }),
    };
}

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
            <div className="border-t border-[#8a2f1f]/25 py-5">
                <p className="text-[#8a2f1f]">{error}</p>
            </div>
        );
    }

    const ownedTrips = trips.filter((trip) => trip.ownerId === user?.id);
    const invitedTrips = trips.filter((trip) => trip.ownerId !== user?.id);

    /* No card: each trip is an entry in a departure board written on the sheet,
       its departure date set as a stamp in a left gutter. */
    function renderTrips(items: TripSummary[], isOwner: boolean) {
        return (
            <ul className="divide-y divide-[#a9771f]/55">
                {items.map((trip) => {
                    const departure = splitDate(trip.startDate);
                    return (
                        <li
                            key={trip.tripId}
                            className="group relative flex items-stretch gap-4 py-8 transition-colors hover:bg-[#faf1dd]/40 sm:gap-7"
                        >
                            <div className="flex w-14 shrink-0 flex-col items-center text-center sm:w-24 sm:pr-5">
                                <span className="text-[0.62rem] font-semibold uppercase leading-none tracking-[0.12em] text-[#7a4a13] sm:text-[0.66rem]">
                                    Avresa
                                </span>
                                <span className="mt-1 font-hand text-[2.8rem] font-bold leading-none tabular-nums text-[#2f2113] sm:text-[3.2rem]">
                                    {departure.day}
                                </span>
                                <span className="font-hand text-[1.5rem] font-bold leading-none text-[#4a3020] sm:text-[1.65rem]">
                                    {departure.month}
                                </span>
                                <span className="mt-0.5 text-[0.8rem] font-semibold tabular-nums text-[#6b4526]">
                                    {departure.year}
                                </span>
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="text-[0.72rem] font-semibold uppercase leading-none tracking-[0.12em] text-[#7a4a13] sm:text-[0.76rem]">
                                    {isOwner
                                        ? "Du är skapare"
                                        : "Du är inbjuden deltagare"}
                                </p>
                                <Link
                                    to={`/trips/${trip.tripId}`}
                                    className="mt-1 block font-hand text-[2.3rem] font-bold leading-tight text-[#2f2113] underline-offset-4 transition-colors group-hover:text-[#5a3b26] group-hover:underline group-hover:decoration-[#a9771f]/50 group-hover:decoration-1 sm:text-[2.75rem] after:absolute after:inset-0"
                                >
                                    {trip.title}
                                </Link>
                                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-semibold text-[#4a3020]">
                                    <span>
                                        {trip.ownerId === null ? "Resan saknar ägare" : `Skapare: ${trip.ownerName}`}
                                    </span>
                                    <span aria-hidden="true" className="hidden text-[#a9771f]/70 sm:inline">·</span>
                                    <span>Skapad {formatDate(trip.createdAt)}</span>
                                    <span aria-hidden="true" className="hidden text-[#a9771f]/70 sm:inline">·</span>
                                    <span>Deltagare ({trip.participantCount})</span>
                                </p>
                            </div>

                            {isOwner && (
                                <div className="relative z-10 shrink-0">
                                    <DeleteTripButton
                                        tripId={trip.tripId}
                                        title={trip.title}
                                        onDeleted={handleTripDeleted}
                                    />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <h2 className="flex items-center gap-3 font-hand text-[3.5rem] font-bold leading-none text-[#3b2d1a] sm:text-[4.25rem]">
                <img src={compass} alt="" aria-hidden="true" className="hidden h-12 w-12 shrink-0 opacity-90 sm:block" />
                Mina resor
            </h2>
            <span className="gold-rule -mt-3 ml-[3.75rem] block" aria-hidden="true" />
            <div className="notebook mt-1 min-h-[calc(100dvh-12rem)]">
            <span aria-hidden="true" className="notebook-lines" />
            <div className="relative">
            {trips.length === 0 ? (
                /* Nothing written on the page yet: the heading stays, and the
                   emptiness sits under the same ruling as the ledger rows. */
                <div className="ml-[var(--notebook-margin)] flex flex-col items-center gap-6 px-6 pb-16 pt-10 text-center">
                    <p className="font-hand text-[2.2rem] font-bold text-[#3b2d1a]">
                        Du har inga sparade resor än
                    </p>

                    <Link to="/trips/new" className="btn-primary text-lg">
                        Skapa din första resa
                    </Link>
                </div>
            ) : (
                <>
                    {ownedTrips.length > 0 && renderTrips(ownedTrips, true)}
                    {invitedTrips.length > 0 && (
                        <section aria-labelledby="invited-trips-heading" className="mt-12">
                            <h3 id="invited-trips-heading" className="mb-3 ml-[var(--notebook-margin)] font-hand text-[2.4rem] font-bold leading-none text-[#3b2d1a] sm:text-[2.75rem]">
                                Resor du deltar i
                            </h3>
                            {renderTrips(invitedTrips, false)}
                        </section>
                    )}
                </>
            )}
            </div>
            </div>
        </div>
    );
}

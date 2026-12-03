import { useEffect, useMemo, useState } from "react";
import type { TripInfoType } from "../trips";
import {
    getTripInfo,
    reorderTripDestinations,
    deleteTripDestination,
} from "../TripFetch";
import { formatDate } from "../../../shared/formatDate";
import { Link } from "react-router";
import { ApiError } from "../../../api/ApiClient";
import { useAuth } from "../../../context/AuthContext";
import { SentInvitations } from "../../invitations/SentInvitations";
import { TripNotes } from "../../trip-notes/components/TripNotes";
import { DestinationAccordion } from "./DestinationAccordion";
import { TripMembers } from "../../trip-members/TripMembers";
import { LeaveTripButton } from "./LeaveTripButton";
import { TripEvents } from "./TripEvents";
import { cityGradient } from "../../explore/cityCovers";
import { UserAvatar } from "../../../shared/components/UserAvatar";
import { ClaimTripOwnershipButton } from "./ClaimTripOwnershipButton";
import { UpdateTripModal } from "./UpdateTripModal";
import compass from "../../../images/icons/kompassikon.png";

function dayCount(startDate: string, endDate: string): number {
    const start = new Date(`${startDate}T00:00:00`).getTime();
    const end = new Date(`${endDate}T00:00:00`).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
    return Math.max(1, Math.round((end - start) / 86_400_000) + 1);
}

const chipClass =
    "inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-sm font-medium text-white backdrop-blur";

export function TripInfo({ tripId }: { tripId: number }) {
    const { user } = useAuth();
    const [error, setError] = useState("");
    const [destinationError, setDestinationError] = useState("");
    const [deletingDestinationId, setDeletingDestinationId] = useState<
        number | null
    >(null);
    const [isLoading, setIsLoading] = useState(true);
    const [trip, setTrip] = useState<TripInfoType>();
    const [eventsVersion, setEventsVersion] = useState(0);
    const [activitiesVersion, setActivitiesVersion] = useState(0);
    function refreshHistory() {
        setEventsVersion(current => current + 1);
    }
     function refreshActivitiesAndHistory() {
         setActivitiesVersion(current => current + 1);
         refreshHistory();
    }
    const [isEditOpen, setIsEditOpen] = useState(false);

    useEffect(() => {
        getTripInfo(tripId)
            .then((data) => setTrip(data))
            .catch((err) => {
                console.error(err);
                if (err instanceof ApiError && err.status === 404) {
                    setError("resan hittades inte");
                } else if (err instanceof ApiError && err.status === 403) {
                    setError("Du har inte tillgång till resan");
                } else setError("Kunde inte hämta resan, försök igen");
            })
            .finally(() => setIsLoading(false));
    }, [tripId]);

    const destinationOptions = useMemo(
        () =>
            trip?.destinations.map((d) => ({
                id: d.id,
                label: d.city,
                cityId: d.cityId,
            })) ?? [],
        [trip]
    );

    if (isLoading) {
        return (
            <div className="mx-auto max-w-4xl">
                <div className="rounded-xl border border-[#c9b28a] bg-[#faf1dd] px-6 py-8 text-[#77613f]">
                    Laddar resa...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mx-auto max-w-4xl">
                <Link
                    to="/trips"
                    className="mb-5 inline-flex items-center text-sm font-medium text-[#6b4526] hover:text-[#3b2d1a] hover:underline"
                >
                    ← Tillbaka till mina resor
                </Link>
                <div
                    role="alert"
                    className="rounded-xl border border-[#d9a892] bg-[#f7e3da] px-6 py-5 text-[#8a2f1f]"
                >
                    {error}
                </div>
            </div>
        );
    }

    if (!trip) {
        return (
            <div className="mx-auto max-w-4xl">
                <p className="rounded-xl border border-[#c9b28a] bg-[#faf1dd] px-6 py-8 text-[#77613f]">
                    Resan finns inte
                </p>
            </div>
        );
    }

    const moveDestination = async (index: number, direction: -1 | 1) => {
        const nextIndex = index + direction;
        if (!trip || nextIndex < 0 || nextIndex >= trip.destinations.length)
            return;
        const updated = [...trip.destinations];
        [updated[index], updated[nextIndex]] = [
            updated[nextIndex],
            updated[index],
        ];
        setTrip({ ...trip, destinations: updated });
        try {
            await reorderTripDestinations(
                trip.id,
                updated.map((destination) => destination.id)
            );
            setDestinationError("");
            refreshHistory();
        } catch (err) {
            console.error(err);
            setTrip({ ...trip, destinations: trip.destinations });
            setDestinationError("Kunde inte ändra destinationernas ordning");
        }
    };

    const removeDestination = async (destinationId: number, city: string) => {
        if (!window.confirm(`Ta bort ${city} och dess aktiviteter från resan?`))
            return;

        setDeletingDestinationId(destinationId);
        try {
            await deleteTripDestination(trip.id, destinationId);
            setTrip(
                (current) =>
                    current && {
                        ...current,
                        destinations: current.destinations.filter(
                            (destination) => destination.id !== destinationId
                        ),
                    }
            );
            setDestinationError("");
            refreshHistory();
        } catch (err) {
            console.error(err);
            setDestinationError(
                "Kunde inte ta bort destinationen. Försök igen."
            );
        } finally {
            setDeletingDestinationId(null);
        }
    };

    const isOwner = user != null && user.id === trip.ownerId;
    const isOwnerless = trip.ownerId === null;
    const cover = cityGradient(trip.destinations[0]?.city ?? trip.title);

    return (
        <div className="mx-auto max-w-6xl">
            <Link
                to="/trips"
                className="mb-4 inline-flex items-center text-sm font-medium text-[#6b4526] hover:text-[#3b2d1a] hover:underline"
            >
                ← Tillbaka till mina resor
            </Link>

            <header className="overflow-hidden rounded-2xl border-b-2 border-b-[#d2a548]/50 paper-panel shadow-sm">
                <div className="relative">
                    <img
                        src={cover}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#3a2618]/90 via-[#3a2618]/55 to-[#3a2618]/25" />

                    <div className="relative px-5 py-8 sm:px-8 sm:py-10">
                        <h1 className="text-3xl font-bold tracking-tight text-white drop-shadow-sm sm:text-4xl">
                            {trip.title}
                        </h1>
                        <p className="mt-2 text-white/85">
                            {formatDate(trip.startDate)} –{" "}
                            {formatDate(trip.endDate)}
                        </p>
                        <p className="mt-1 text-sm text-white/70">
                            Skapad {formatDate(trip.createdAt)}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                            <span className={chipClass}>
                                {trip.destinations.length} destinationer
                            </span>
                            <span className={chipClass}>
                                {dayCount(trip.startDate, trip.endDate)} dagar
                            </span>
                        </div>
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                            <UserAvatar
                                imageUrl={null}
                                name={trip.ownerName ?? "Ingen ägare"}
                                className="h-9 w-9 ring-2 ring-white/70"
                            />
                            <div className="text-white">
                                <p className="text-xs font-medium uppercase tracking-wide text-white/70">
                                    Resans ägare
                                </p>
                                <p className="font-medium">{trip.ownerName ?? "Ingen ägare"}</p>
                            </div>
                            {isOwner && (
                                <button
                                    type="button"
                                    onClick={() => setIsEditOpen(true)}
                                    className="ml-auto rounded-lg border border-white/60
                        bg-white/10 px-4 py-2 text-sm font-medium text-white
                        backdrop-blur transition hover:bg-white/20"
                                >
                                    Redigera
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {isOwnerless && user && (
                <div className="mt-4 rounded-lg bg-[#e7efea] p-4 text-[#235e4f]">
                    <p>
                        Resan saknar ägare. Du kan fortsätta
                        planeringen eller ta över ägarskapet.
                    </p>

                    <ClaimTripOwnershipButton
                        tripId={trip.id}
                        onClaimed={() => {
                            getTripInfo(tripId)
                                .then(setTrip)
                                .then(() =>
                                    setEventsVersion(version => version + 1)
                                )
                                .catch(() =>
                                    setError("Ägarskapet har ändrats. Ladda om sidan.")
                                );
                        }}
                    />
                </div>
            )}

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col gap-6">
                    <section
                        aria-labelledby="itinerary-heading"
                        className="rounded-2xl paper-panel p-5 shadow-sm sm:p-6"
                    >
                        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                            <h2
                                id="itinerary-heading"
                                className="flex items-center gap-2 text-xl font-bold text-[#3b2d1a]"
                            >
                                <img src={compass} alt="" aria-hidden="true" className="h-7 w-7" />
                                Resplan
                            </h2>
                            {trip.destinations.length > 0 && (
                                <span className="text-sm text-[#77613f]">
                                    {trip.destinations.length}{" "}
                                    {trip.destinations.length === 1
                                        ? "destination"
                                        : "destinationer"}
                                </span>
                            )}
                        </div>

                        {destinationError && (
                            <p
                                role="alert"
                                className="mb-3 rounded-lg border border-[#d9a892] bg-[#f7e3da] px-4 py-3 text-sm text-[#8a2f1f]"
                            >
                                {destinationError}
                            </p>
                        )}

                        {trip.destinations.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-[#c9b28a] px-4 py-8 text-center">
                                <p className="text-[#77613f]">
                                    Inga destinationer är tillagda ännu
                                </p>
                                <Link to="/explore" className="btn-primary mt-3 text-sm">
                                    Hitta destinationer
                                </Link>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {trip.destinations.map((d, index) => (
                                    <DestinationAccordion
                                        key={d.id}
                                        tripId={trip.id}
                                        destination={d}
                                        allDestinations={destinationOptions}
                                        tripStartDate={trip.startDate}
                                        tripEndDate={trip.endDate}
                                        index={index}
                                        total={trip.destinations.length}
                                        isRemoving={deletingDestinationId !== null}
                                        onMoveUp={() => moveDestination(index, -1)}
                                        onMoveDown={() => moveDestination(index, 1)}
                                        onRemove={(destinationId, city) => removeDestination(destinationId, city)}
                                        onChanged={refreshActivitiesAndHistory}
                                        refreshVersion={activitiesVersion}
                                    />
                                ))}
                            </div>
                        )}
                    </section>

                    <section
                        aria-labelledby="notes-heading"
                        className="rounded-2xl paper-panel p-5 shadow-sm sm:p-6"
                    >
                        <h2
                            id="notes-heading"
                            className="mb-4 flex items-center gap-2 text-xl font-bold text-[#3b2d1a]"
                        >
                            <img src={compass} alt="" aria-hidden="true" className="h-7 w-7" />
                            Anteckningar
                        </h2>
                        <TripNotes
                            tripId={tripId}
                            tripOwnerId={trip.ownerId}
                            onChanged={refreshHistory}
                        />
                    </section>
                </div>

                <aside className="flex flex-col gap-6 lg:sticky lg:top-6">

                    <TripMembers
                        key={`${trip.id}:${trip.ownerId}`}
                        tripId={trip.id}
                        currentUserId={user?.id}
                        canRemoveMembers={isOwner}
                        onRemoved={() => setEventsVersion(current => current + 1)}
                    />

                    {isOwner && (
                        <SentInvitations tripId={trip.id} />
                    )}

                    {user && !isOwner && (
                        <LeaveTripButton
                            tripId={trip.id}
                            ownerless={trip.ownerId === null}
                        />
                    )}

                    <TripEvents
                        key={trip.id}
                        tripId={trip.id}
                        refreshVersion={eventsVersion}
                    />
                </aside>
            </div>

            <UpdateTripModal
                isOpen={isEditOpen}
                tripId={tripId}
                onClose={() => setIsEditOpen(false)}
                onSaved={(updated) => {
                    setTrip((prev) => (prev ? { ...prev, ...updated } : prev));
                    refreshHistory();
                }}
            />
        </div>
    );
}

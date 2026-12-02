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
import { UpdateTripModal } from "./UpdateTripModal";

function dayCount(startDate: string, endDate: string): number {
    const start = new Date(`${startDate}T00:00:00`).getTime();
    const end = new Date(`${endDate}T00:00:00`).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
    return Math.max(1, Math.round((end - start) / 86_400_000) + 1);
}

const pageClass =
    "mx-auto max-w-6xl rounded-3xl bg-canvas p-4 text-ink ring-1 ring-ink/10 sm:p-6 lg:p-8";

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
            <div className={pageClass}>
                <div className="rounded-xl border border-line/15 bg-card px-6 py-8 text-muted/70">
                    Laddar resa...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={pageClass}>
                <Link
                    to="/trips"
                    className="mb-5 inline-flex items-center text-sm font-medium text-ink hover:text-primary-strong hover:underline"
                >
                    ← Tillbaka till mina resor
                </Link>
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-6 py-5 text-red-700"
                >
                    {error}
                </div>
            </div>
        );
    }

    if (!trip) {
        return (
            <div className={pageClass}>
                <p className="rounded-xl border border-line/15 bg-card px-6 py-8 text-muted/70">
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
        } catch (err) {
            console.error(err);
            setDestinationError(
                "Kunde inte ta bort destinationen. Försök igen."
            );
        } finally {
            setDeletingDestinationId(null);
        }
    };

    const isOwner = user?.id === trip.ownerId;
    const cover = cityGradient(trip.destinations[0]?.city ?? trip.title);

    return (
        <div className={pageClass}>
            <Link
                to="/trips"
                className="mb-4 inline-flex items-center text-sm font-medium text-ink hover:text-primary-strong hover:underline"
            >
                ← Tillbaka till mina resor
            </Link>

            <header className="overflow-hidden rounded-2xl border border-line/15 bg-card shadow-sm">
                <div className="relative">
                    <img
                        src={cover}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-secondary/95 via-secondary/70 to-sky/40" />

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
                                name={trip.ownerName}
                                className="h-9 w-9 ring-2 ring-white/70"
                            />
                            <div className="text-white">
                                <p className="text-xs font-medium uppercase tracking-wide text-white/70">
                                    Resans ägare
                                </p>
                                <p className="font-medium">{trip.ownerName}</p>
                            </div>
                            {user?.id === trip.ownerId && (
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

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col gap-6">
                    <section
                        aria-labelledby="itinerary-heading"
                        className="rounded-2xl border border-line/15 bg-card p-5 shadow-sm sm:p-6"
                    >
                        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                            <h2
                                id="itinerary-heading"
                                className="text-xl font-bold text-ink"
                            >
                                Resplan
                            </h2>
                            {trip.destinations.length > 0 && (
                                <span className="text-sm text-muted/70">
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
                                className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                            >
                                {destinationError}
                            </p>
                        )}

                        {trip.destinations.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-line/25 px-4 py-8 text-center">
                                <p className="text-muted/70">
                                    Inga destinationer är tillagda ännu
                                </p>
                                <Link
                                    to="/explore"
                                    className="mt-3 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-strong"
                                >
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
                                        isRemoving={
                                            deletingDestinationId !== null
                                        }
                                        onMoveUp={() =>
                                            moveDestination(index, -1)
                                        }
                                        onMoveDown={() =>
                                            moveDestination(index, 1)
                                        }
                                        onRemove={(destinationId, city) =>
                                            removeDestination(
                                                destinationId,
                                                city
                                            )
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </section>

                    <section
                        aria-labelledby="notes-heading"
                        className="rounded-2xl border border-line/15 bg-card p-5 shadow-sm sm:p-6"
                    >
                        <h2
                            id="notes-heading"
                            className="mb-4 text-xl font-bold text-ink"
                        >
                            Anteckningar
                        </h2>
                        <TripNotes tripId={tripId} tripOwnerId={trip.ownerId} />
                    </section>
                </div>

                <aside className="flex flex-col gap-6 lg:sticky lg:top-6">
                    {isOwner ? (
                        <>
                            <TripMembers
                                key={trip.id}
                                tripId={trip.id}
                                currentUserId={user.id}
                                canRemoveMembers
                                onRemoved={() =>
                                    setEventsVersion((current) => current + 1)
                                }
                            />
                            <SentInvitations tripId={trip.id} />
                        </>
                    ) : (
                        <section
                            aria-label="Deltagare"
                            className="rounded-xl border border-line/15 bg-card p-5"
                        >
                            <h2 className="text-lg font-bold text-ink">
                                Deltagare
                            </h2>
                            <p className="mt-1 text-sm text-muted/70">
                                Du deltar i den här resan.
                            </p>
                            <LeaveTripButton tripId={trip.id} />
                        </section>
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
                onSaved={(updated) =>
                    setTrip((prev) => (prev ? { ...prev, ...updated } : prev))
                }
            />
        </div>
    );
}

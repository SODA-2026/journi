import { useEffect, useState } from "react";
import type { ActivityResponse, UpdateActivityRequest } from "../ActivitiesTypes";
import { deleteActivity, getActivities, updateActivity } from "../ActivitiesApi";
import { ActivityForm } from "./ActivityForm";
import { ActivityList } from "./ActivityList";
import PlaceSuggestions from "../../places/components/PlaceSuggestions";
import { ApiError } from "../../../api/ApiClient"

interface DestinationOption {
    id: number;
    label: string;
    cityId: number;
}

interface TripActivitiesProps {
    tripId: number;
    destinations: DestinationOption[];
    tripStartDate: string;
    tripEndDate: string;
    onChanged?: () => void;
}

export function TripActivities({ tripId, destinations, tripStartDate, tripEndDate, onChanged }: TripActivitiesProps) {
    const [activities, setActivities] = useState<ActivityResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Loading data during slow fetching
    useEffect(() => {
        let cancelled = false;
        refreshActivities();
        Promise.all(destinations.map((d) => getActivities(tripId, d.id)))
            .then((lists) => {
                if (!cancelled) {
                    setActivities(lists.flat());
                    setError("");
                }
            })
            .catch((err) => {
                console.error(err);
                if (!cancelled) setError("Kunde inte hämta aktiviteter");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [tripId, destinations]);

    if (destinations.length === 0) {
        return (
            <p className="rounded-xl border border-dashed border-[#c9b28a] px-4 py-6 text-center text-sm text-[#77613f]">
                Lägg till ett resmål innan du skapar aktiviteter
            </p>
        );
    }

    async function refreshActivities() {
        try {
            const lists = await Promise.all(
                destinations.map((d) => getActivities(tripId, d.id)),
            );
            setActivities(lists.flat());
            setError("");
        } catch (err) {
            console.error("Failed to refresh activities:", err);
        }
    }

    async function handleActivityChanged() {
        onChanged?.();
        await refreshActivities();
    }

    async function handleUpdate(id: number, data: UpdateActivityRequest) {
        await updateActivity(id, data);
        await handleActivityChanged();
    }

    async function handleDelete(id: number) {
        try{
            await deleteActivity(id);
            await refreshActivities();
        } catch (e) {
            if(e instanceof ApiError && e.status === 403){
                // Users can only delete their own activities
                alert("Du kan bara ta bort dina egna aktiviteter.")
            } else if(e instanceof ApiError && e.status === 404) {
                // Activities that are deleted or ones that they don't have access to
                await refreshActivities();
            } else {
                alert("Kunde inte ta bort aktiviteten")
            }
        }

    }

    return (
        <div className="flex flex-col gap-5">
            <ActivityForm
                tripId={tripId}
                destinations={destinations}
                tripStartDate={tripStartDate}
                tripEndDate={tripEndDate}
                onCreated={handleActivityChanged}
            />

            {loading ? (
                <p className="text-sm text-[#3b2d1a]/70">
                    Laddar aktiviteter...
                </p>
            ) : error ? (
                <p
                    role="alert"
                    className="rounded-lg border border-[#d9a892] bg-[#f7e3da] px-4 py-3 text-sm text-[#8a2f1f]"
                >
                    {error}
                </p>
            ) : (
                <ActivityList
                    activities={activities}
                    destinations={destinations}
                    tripStartDate={tripStartDate}
                    tripEndDate={tripEndDate}
                    onUpdate={handleUpdate}
                    onDelete={handleDelete}
                />
            )}

            {/* New suggestions of places for every destinations */}

            {destinations.map((d) => (
                <PlaceSuggestions key={d.id} cityId={d.cityId} cityName={d.label} tripId={tripId} onActivityAdded={handleActivityChanged}/>
            ))}
        </div>
    );
}

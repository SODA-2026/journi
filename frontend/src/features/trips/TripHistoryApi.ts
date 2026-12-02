import { api } from "../../api/ApiClient";

export type EventCategory = "TRIP" | "MEMBER" | "DESTINATION" | "ACTIVITY" | "NOTE";
export interface HistoryEvent {
    id: number;
    eventType: string;
    entityType: EventCategory;
    entityId: number | null;
    entityName: string | null;
    actorId: number | null;
    actorName: string | null;
    createdAt: string;
}
export interface HistoryPage {
    content: HistoryEvent[];
    page: number;
    size: number;
    hasNext: boolean;
}
export function getTripHistory(tripId: number, category: EventCategory | "ALL", page: number, size: number): Promise<HistoryPage> {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (category !== "ALL") params.set("category", category);
    return api(`/api/trips/${tripId}/events?${params}`);
}

import { useEffect, useState } from "react";
import { getTripHistory, type HistoryEvent, type HistoryPage, type EventCategory } from "../TripHistoryApi";
import { useAuth } from "../../../context/AuthContext";

const categories: { value: EventCategory | "ALL"; label: string }[] = [
    { value: "ALL", label: "Alla händelser" }, { value: "TRIP", label: "Resan" },
    { value: "MEMBER", label: "Medlemmar" }, { value: "DESTINATION", label: "Destinationer" },
    { value: "ACTIVITY", label: "Aktiviteter" }, { value: "NOTE", label: "Anteckningar" },
];
const actions: Record<string, string> = {
    TRIP_CREATED: "skapade resan", TRIP_UPDATED: "redigerade resan", TRIP_ARCHIVED: "arkiverade resan",
    DESTINATION_ADDED: "lade till ett resmål", DESTINATION_UPDATED: "ändrade resmålens ordning",
    DESTINATION_REMOVED: "tog bort ett resmål", ACTIVITY_CREATED: "lade till en aktivitet",
    ACTIVITY_UPDATED: "redigerade en aktivitet", ACTIVITY_DELETED: "tog bort en aktivitet",
    NOTE_CREATED: "skapade en anteckning", NOTE_UPDATED: "redigerade en anteckning", NOTE_DELETED: "tog bort en anteckning",
};
function message(event: HistoryEvent, userId?: number) {
    if (event.eventType === "OWNER_DELETED") {
        return "Ägarens konto har tagits bort. Resan saknar ägare.";
    }
    if (event.eventType === "OWNER_CLAIMED") {
        const actor = event.actorId !== null && event.actorId === userId
            ? "Du" : event.actorName ?? "Borttagen användare";
        return `${actor} tog över ägarskapet.`;
    }
    const actor = event.actorId !== null && event.actorId === userId ? "Du" : event.actorName ?? "En deltagare";
    const name = event.entityName ?? "En deltagare";
    if (event.eventType === "MEMBER_JOINED") return `${event.entityId === userId ? "Du" : name} gick med i resan.`;
    if (event.eventType === "MEMBER_LEFT") return `${event.entityId === userId ? "Du" : name} har lämnat resan.`;
    if (event.eventType === "MEMBER_REMOVED") return `${actor} tog bort ${name} från resan.`;
    const action = actions[event.eventType] ?? "uppdaterade resan";
    return `${actor} ${action}${event.entityName && event.entityType !== "NOTE" ? `: ${event.entityName}` : ""}.`;
}

export function TripEvents({ tripId, refreshVersion = 0 }: { tripId: number; refreshVersion?: number }) {
    const { user } = useAuth();
    const [expanded, setExpanded] = useState(false);
    const [category, setCategory] = useState<EventCategory | "ALL">("ALL");
    const [page, setPage] = useState(0);
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState<HistoryPage | null>(null);
    const [error, setError] = useState(false);
    const [loading, setLoading] = useState(true);
    const size = expanded ? 20 : 5;

    useEffect(() => {
        let active = true;
        let latest = 0;
        function refresh() {
            const request = ++latest;
            setLoading(true);
            setError(false);
            getTripHistory(tripId, category, page, size).then(data => {
                if (active && request === latest) setResult(data);
            }).catch(() => {
                if (active && request === latest) { setError(true); setResult(null); }
            }).finally(() => {
                if (active && request === latest) setLoading(false);
            });
        }
        refresh();
        window.addEventListener("focus", refresh);
        return () => { active = false; window.removeEventListener("focus", refresh); };
    }, [tripId, category, page, size, retry, refreshVersion]);

    function resetView() { setResult(null); setLoading(true); setPage(0); }
    const events = result?.content ?? [];
    return (
        <section aria-label="Händelsehistorik" className="border-t border-[#d8c49e] px-5 py-5 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#3b2d1a]">Händelsehistorik</h2>
                <button type="button" className="text-sm font-semibold text-[#6b4526] hover:underline" onClick={() => { resetView(); setCategory("ALL"); setExpanded(!expanded); }}>
                    {expanded ? "Visa senaste händelserna" : "Visa hela historiken"}
                </button>
            </div>
            {expanded && <label className="my-3 block text-sm text-[#77613f]">Kategori
                <select className="ml-3 rounded-lg border border-[#c9b28a] bg-[#faf1dd] p-2" value={category} onChange={e => { resetView(); setCategory(e.target.value as EventCategory | "ALL"); }}>
                    {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
            </label>}
            {loading ? <p role="status" className="mt-3">Laddar händelser...</p> : error ?
                <div role="alert" className="mt-3 text-[#8a2f1f]">Kunde inte hämta händelser. <button type="button" onClick={() => setRetry(n => n + 1)} className="underline">Försök igen</button></div> :
                events.length === 0 ? <p className="mt-3 text-[#77613f]">Inga händelser ännu.</p> :
                <ul className="mt-4 space-y-3" aria-live="polite">
                    {events.map((event, index) => {
                        const date = new Date(event.createdAt).toLocaleDateString("sv-SE", { dateStyle: "long" });
                        const previousDate = index > 0 ? new Date(events[index - 1].createdAt).toLocaleDateString("sv-SE", { dateStyle: "long" }) : null;
                        return <li key={event.id}>
                            {date !== previousDate && <p className="mb-2 text-sm font-semibold text-[#77613f]">{date}</p>}
                            <div className="flex items-start justify-between gap-3 rounded-lg bg-[#f7ecd6] px-4 py-3">
                                <div><p className="text-[#3b2d1a]">{message(event, user?.id)}</p><p className="text-xs text-[#77613f]">{categories.find(c => c.value === event.entityType)?.label}</p></div>
                                <time dateTime={event.createdAt} className="shrink-0 text-sm text-[#77613f]">{new Date(event.createdAt).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" })}</time>
                            </div>
                        </li>;
                    })}
                </ul>}
            {expanded && <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                <button type="button" disabled={loading || page === 0} onClick={() => { setLoading(true); setPage(n => n - 1); }} className="rounded-lg border border-[#c9b28a] px-3 py-2 text-[#3b2d1a] hover:bg-[#f0e2c4] disabled:opacity-40">Föregående</button>
                <span>Sida {page + 1}</span>
                <button type="button" disabled={loading || !result?.hasNext} onClick={() => { setLoading(true); setPage(n => n + 1); }} className="rounded-lg border border-[#c9b28a] px-3 py-2 text-[#3b2d1a] hover:bg-[#f0e2c4] disabled:opacity-40">Nästa</button>
            </div>}
            <button type="button" disabled={loading} onClick={() => setRetry(n => n + 1)} className="mt-3 text-sm text-[#6b4526] hover:underline disabled:opacity-40">Uppdatera historiken</button>
        </section>
    );
}

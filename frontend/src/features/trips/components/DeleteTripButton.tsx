import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteTrip } from "../TripFetch";

type DeleteTripButtonProps = {
    tripId: number;
    title: string;
    onDeleted: (tripId: number) => void;
};

export function DeleteTripButton({ tripId, title, onDeleted }: DeleteTripButtonProps) {
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");

    async function handleDelete() {
        if (deleting) return;
        if (!window.confirm(`Ta bort resan "${title}"? Det går inte att ångra.`)) return;

        setDeleting(true);
        setError("");
        try {
            await deleteTrip(tripId);
            onDeleted(tripId);
        } catch (err) {
            console.error("Failed to delete trip:", err);
            setError("Kunde inte ta bort resan. Försök igen.");
            setDeleting(false);
        }
    }

    return (
        <div className="shrink-0">
            <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                aria-label={`Ta bort resan ${title}`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#ce625c] px-4 text-base text-[#f04444] transition-colors hover:bg-[#fff5f4] focus-visible:ring-2 focus-visible:ring-[#ce625c] disabled:opacity-50"
            >
                <Trash2 size={20} aria-hidden="true" />
                {deleting ? "Tar bort…" : "Ta bort"}
            </button>
            {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        </div>
    );
}
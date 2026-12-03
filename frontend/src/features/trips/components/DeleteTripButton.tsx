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
        if (!window.confirm(`Delete "${title}"? This can't be undone.`)) return;

        setDeleting(true);
        setError("");
        try {
            await deleteTrip(tripId);
            onDeleted(tripId);
        } catch (err) {
            console.error("Failed to delete trip:", err);
            setError("Could not delete the trip. Please try again.");
            setDeleting(false);
        }
    }

    return (
        <div className="shrink-0">
            <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                aria-label={`Delete trip ${title}`}
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-[#8a2f1f]/80 transition-colors hover:bg-[#8a2f1f]/10 hover:text-[#8a2f1f] focus-visible:outline-2 focus-visible:outline-[#a9771f] disabled:opacity-50"
            >
                <Trash2 size={15} aria-hidden="true" />
                {deleting ? "Deleting…" : "Delete"}
            </button>
            {error && <p role="alert" className="mt-2 text-sm text-[#8a2f1f]">{error}</p>}
        </div>
    );
}
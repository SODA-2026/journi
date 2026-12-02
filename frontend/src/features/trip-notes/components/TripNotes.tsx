import { useEffect, useState } from "react";
import { deleteTripNote, getTripNotes, updateTripNote } from "../TripNoteApi";
import type { TripNote } from "../tripNotes";
import { TripNoteForm } from "./TripNoteForm";
import { TripNotesList } from "./TripNotesList";
import { useAuth } from "../../../context/AuthContext";

type TripNotesProps = {
    tripId: number;
    tripOwnerId: number | null;
    onChanged?: () => void;
};

export function TripNotes({ tripId, tripOwnerId, onChanged }: TripNotesProps) {
    const { user } = useAuth();
    const [notes, setNotes] = useState<TripNote[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [deleteError, setDeleteError] = useState("");
    const [deletingNoteId, setDeletingNoteId] = useState<number | null>(null);
    const [isFormVisible, setIsFormVisible] = useState(false);

    useEffect(() => {
        async function loadNotes() {
            setIsLoading(true);
            setError("");

            try {
                const data = await getTripNotes(tripId);
                setNotes(data);
            } catch (error) {
                console.error("Failed to load trip notes:", error);
                setError("Kunde inte hämta anteckningarna");
            } finally {
                setIsLoading(false);
            }
        }

        loadNotes();
    }, [tripId]);

    async function handleDelete(noteId: number) {
        if (!window.confirm("Vill du ta bort anteckningen?")) return;

        setDeletingNoteId(noteId);
        setDeleteError("");

        try {
            await deleteTripNote(tripId, noteId);
            setNotes((current) => current.filter((note) => note.id !== noteId));
            onChanged?.();
        } catch (error) {
            console.error("Failed to delete trip note:", error);
            setDeleteError("Kunde inte ta bort anteckningen");
        } finally {
            setDeletingNoteId(null);
        }
    }

    async function handleUpdate(noteId: number, content: string) {
        const updated = await updateTripNote(tripId, noteId, { content });
        setNotes((current) =>
            current.map((note) => (note.id === noteId ? updated : note)),
        );
    }

    if (isLoading) {
        return <p className="text-sm text-[#526c62]">Laddar anteckningar...</p>;
    }

    if (error) {
        return (
            <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
                {error}
            </p>
        );
    }

    return (
        <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#526c62]">
                    {notes.length === 0
                        ? "Spara idéer och påminnelser för resan."
                        : `${notes.length} ${notes.length === 1 ? "anteckning" : "anteckningar"}`}
                </p>
                <button
                    type="button"
                    onClick={() => setIsFormVisible((visible) => !visible)}
                    className="rounded-lg border border-[#235e4f] px-4 py-2 text-sm font-medium text-[#235e4f] transition hover:bg-[#235e4f]/10"
                >
                    {isFormVisible ? "Avbryt" : "Lägg till anteckning"}
                </button>
            </div>

            {isFormVisible && (
                <TripNoteForm
                    tripId={tripId}
                    onCreated={(note) => {
                        setNotes((current) => [note, ...current]);
                        setIsFormVisible(false);
                        onChanged?.();
                    }}
                />
            )}

            <TripNotesList
                notes={notes}
                deletingNoteId={deletingNoteId}
                onDelete={handleDelete}
                onUpdate={handleUpdate}
                currentUserId={user?.id ?? null}
                tripOwnerId={tripOwnerId}
            />
            {deleteError && (
                <p role="alert" className="mt-3 text-sm text-red-700">
                    {deleteError}
                </p>
            )}
        </section>
    );
}

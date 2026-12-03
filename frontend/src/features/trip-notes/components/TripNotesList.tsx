import { useState } from "react";
import { formatDate } from "../../../shared/formatDate";
import type { TripNote } from "../tripNotes";

type TripNotesListProps = {
    notes: TripNote[];
    deletingNoteId: number | null;
    onDelete: (noteId: number) => void;
    onUpdate: (noteId: number, content: string) => Promise<void>;
    currentUserId: number | null;
    tripOwnerId: number | null;
};

export function TripNotesList({
    notes,
    deletingNoteId,
    onDelete,
    onUpdate,
    currentUserId,
    tripOwnerId,
}: TripNotesListProps) {
    const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
    const [draft, setDraft] = useState("");
    const [savingNoteId, setSavingNoteId] = useState<number | null>(null);
    const [updateError, setUpdateError] = useState<{ id: number; message: string } | null>(null);

    function startEditing(note: TripNote) {
        setEditingNoteId(note.id);
        setDraft(note.content);
        setUpdateError(null);
    }

    function cancelEditing() {
        setEditingNoteId(null);
        setDraft("");
        setUpdateError(null);
    }

    async function saveNote(noteId: number) {
        const content = draft.trim();
        if (!content || savingNoteId !== null) return;

        setSavingNoteId(noteId);
        setUpdateError(null);
        try {
            await onUpdate(noteId, content);
            setEditingNoteId(null);
            setDraft("");
        } catch (error) {
            console.error("Failed to update trip note:", error);
            setUpdateError({ id: noteId, message: "Kunde inte spara anteckningen" });
        } finally {
            setSavingNoteId(null);
        }
    }

    if (notes.length === 0) {
        return (
            <p className="rounded-lg border border-dashed border-[#c9b28a] px-4 py-6 text-center text-sm text-[#77613f]">
                Det finns inga anteckningar ännu.
            </p>
        );
    }

    return (
        <ul className="flex flex-col gap-3">
            {notes.map((note) => {
                const canEdit =
                    currentUserId !== null && note.authorId === currentUserId;
                const canDelete =
                    currentUserId !== null &&
                    (note.authorId === currentUserId ||
                        tripOwnerId === currentUserId);
                const isEditing = editingNoteId === note.id;

                return (
                    <li
                        key={note.id}
                        className="rounded-xl paper-panel p-4"
                    >
                        {isEditing ? (
                            <div className="flex flex-col gap-2">
                                <label
                                    htmlFor={`trip-note-${note.id}`}
                                    className="text-sm font-medium text-[#3b2d1a]"
                                >
                                    Redigera anteckning
                                </label>
                                <textarea
                                    id={`trip-note-${note.id}`}
                                    value={draft}
                                    onChange={(event) => setDraft(event.target.value)}
                                    disabled={savingNoteId === note.id}
                                    rows={4}
                                    className="w-full resize-y rounded-lg border border-[#c9b28a] bg-[#faf1dd] px-3 py-2 text-base text-[#3b2d1a] focus:border-[#a9771f] focus:outline-none focus:ring-2 focus:ring-[#a9771f]/25 disabled:opacity-60"
                                />
                                {updateError?.id === note.id && (
                                    <p role="alert" className="text-sm text-[#8a2f1f]">
                                        {updateError.message}
                                    </p>
                                )}
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => saveNote(note.id)}
                                        disabled={savingNoteId === note.id || !draft.trim()}
                                        className="rounded-lg bg-[#6b4526] px-4 py-2 text-sm font-medium text-white hover:bg-[#3b2d1a] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {savingNoteId === note.id ? "Sparar..." : "Spara"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={cancelEditing}
                                        disabled={savingNoteId === note.id}
                                        className="rounded-lg border border-[#c9b28a] px-4 py-2 text-sm font-medium text-[#3b2d1a] hover:border-[#a9771f] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Avbryt
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <p className="whitespace-pre-wrap text-[#3b2d1a]">
                                    {note.content}
                                </p>
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#77613f]">
                                    <span>
                                        {note.authorName
                                            ? `Av ${note.authorName}`
                                            : "Okänd författare"}{" "}
                                        ·{" "}
                                        <time dateTime={note.createdAt}>
                                            {formatDate(note.createdAt)}
                                        </time>
                                    </span>
                                    {(canEdit || canDelete) && (
                                        <div className="flex gap-2">
                                            {canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={() => startEditing(note)}
                                                    disabled={deletingNoteId === note.id}
                                                    className="rounded-lg border border-[#c9b28a] px-3 py-1 text-sm font-medium text-[#3b2d1a] transition hover:border-[#a9771f] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    Redigera
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => onDelete(note.id)}
                                                disabled={deletingNoteId === note.id}
                                                className="rounded-lg border border-red-300 px-3 py-1 text-sm font-medium text-[#8a2f1f] transition hover:bg-[#f7e3da] disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {deletingNoteId === note.id
                                                    ? "Tar bort..."
                                                    : "Ta bort"}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

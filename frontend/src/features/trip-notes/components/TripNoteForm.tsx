import { useState, type FormEvent } from "react";
import { createTripNote } from "../TripNoteApi";
import type { TripNote } from "../tripNotes";

type TripNoteFormProps = {
    tripId: number;
    onCreated: (note: TripNote) => void;
};

export function TripNoteForm({ tripId, onCreated }: TripNoteFormProps) {
    const [content, setContent] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!content.trim() || isSaving) return;

        setIsSaving(true);
        setError("");

        try {
            const note = await createTripNote(tripId, {
                content: content.trim(),
            });
            setContent("");
            onCreated(note);
        } catch (error) {
            console.error("Failed to create trip note:", error);
            setError("Kunde inte spara anteckningen");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="mb-4 flex flex-col gap-2 rounded-xl border border-[#c9b28a] bg-[#f7ecd6] p-4"
        >
            <label
                htmlFor="trip-note-content"
                className="text-sm font-medium text-[#3b2d1a]"
            >
                Ny anteckning
            </label>
            <textarea
                id="trip-note-content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                disabled={isSaving}
                required
                rows={4}
                placeholder="Skriv en anteckning..."
                className="w-full resize-y rounded-lg border border-[#c9b28a] bg-[#faf1dd] px-3 py-2 text-base text-[#3b2d1a] focus:border-[#a9771f] focus:outline-none focus:ring-2 focus:ring-[#a9771f]/25 disabled:opacity-60"
            />
            <div>
                <button
                    type="submit"
                    disabled={isSaving || !content.trim()}
                    className="rounded-lg bg-[#6b4526] px-4 py-2 text-white hover:bg-[#3b2d1a] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isSaving ? "Sparar..." : "Spara anteckning"}
                </button>
            </div>
            {error && (
                <p role="alert" className="text-sm text-[#8a2f1f]">
                    {error}
                </p>
            )}
        </form>
    );
}

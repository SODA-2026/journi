import { useEffect, useState, type FormEvent } from "react";
import type { TripUpdateRequest } from "../trips";
import { getTripInfo, updateTripFetch } from "../TripFetch";
import { ApiError } from "../../../api/ApiClient";

const emptyUpdateForm: TripUpdateRequest = {
    title: "",
    startDate: "",
    endDate: "",
};

type UpdateTripModalProps = {
    isOpen: boolean;
    tripId: number;
    onClose: () => void;
    onSaved: (updated: TripUpdateRequest) => void;
};

export function UpdateTripModal({
    isOpen,
    tripId,
    onClose,
    onSaved,
}: UpdateTripModalProps) {
    const [updateForm, setUpdateForm] = useState({ ...emptyUpdateForm });
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [submitError, setSubmitError] = useState("");

    // Hämta resans nuvarande värden varje gång modalen öppnas
    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;

        setIsLoading(true);
        setError("");
        setSubmitError("");

        getTripInfo(tripId)
            .then((data) => {
                if (!cancelled)
                    setUpdateForm({
                        title: data.title,
                        startDate: data.startDate,
                        endDate: data.endDate,
                    });
            })
            .catch((err) => {
                console.error(err);
                if (cancelled) return;
                if (err instanceof ApiError && err.status === 404) {
                    setError("Resan hittades inte");
                } else if (err instanceof ApiError && err.status === 403) {
                    setError("Du har inte tillgång till resan");
                } else {
                    setError("Kunde inte hämta resan, försök igen");
                }
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [isOpen, tripId]);

    // Stäng med Esc
    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [isOpen, onClose]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setUpdateForm({ ...updateForm, [name]: value });
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSubmitError("");

        if (updateForm.title.trim() === "") {
            setSubmitError("Titeln får inte vara tom");
            return;
        }

        try {
            const updated = await updateTripFetch(tripId, updateForm);
            onSaved(updated);
            onClose();
        } catch (err) {
            console.error(err);
            if (err instanceof ApiError && err.status === 400) {
                setSubmitError(err.message);
            } else {
                setSubmitError("Kunde inte spara ändringarna, försök igen");
            }
        }
    };

    if (!isOpen) return null;

    const inputClass =
        "w-full rounded-full border-2 border-[#13254b] bg-white px-6 py-3.5 text-lg text-[#13254b] focus:outline-none focus:ring-4 focus:ring-[#ffc834]/60";
    const labelClass = "text-lg font-bold text-[#13254b]";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#13254b]/60 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-trip-title"
                onClick={(e) => e.stopPropagation()}
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl sm:p-8"
            >
                <div className="mb-6 flex items-start justify-between gap-4">
                    <div>
                        <p className="font-[Caveat,cursive] text-2xl text-[#c2410c]">
                            Ändrade planer?
                        </p>
                        <h2
                            id="edit-trip-title"
                            className="text-3xl font-extrabold tracking-tight text-[#13254b]"
                        >
                            Redigera resa
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Stäng"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#13254b] text-xl font-bold text-[#13254b] hover:bg-[#13254b]/5"
                    >
                        ×
                    </button>
                </div>

                {isLoading ? (
                    <p className="text-lg text-[#13254b]/70">Laddar resa...</p>
                ) : error ? (
                    <p
                        role="alert"
                        className="rounded-2xl border-2 border-dashed border-[#c2410c] bg-[#ffe3cc] px-5 py-4 font-medium text-[#9a3412]"
                    >
                        {error}
                    </p>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-6"
                    >
                        <div className="flex flex-col gap-2">
                            <label htmlFor="title" className={labelClass}>
                                Titel
                            </label>
                            <input
                                id="title"
                                type="text"
                                name="title"
                                value={updateForm.title}
                                onChange={handleChange}
                                required
                                maxLength={150}
                                className={inputClass}
                            />
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2">
                            <div className="flex flex-col gap-2">
                                <label
                                    htmlFor="startDate"
                                    className={labelClass}
                                >
                                    Startdatum
                                </label>
                                <input
                                    type="date"
                                    name="startDate"
                                    id="startDate"
                                    value={updateForm.startDate}
                                    onChange={handleChange}
                                    required
                                    className={inputClass}
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label htmlFor="endDate" className={labelClass}>
                                    Slutdatum
                                </label>
                                <input
                                    type="date"
                                    name="endDate"
                                    id="endDate"
                                    value={updateForm.endDate}
                                    onChange={handleChange}
                                    required
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        {submitError && (
                            <p
                                role="alert"
                                className="rounded-2xl border-2 border-dashed border-[#c2410c] bg-[#ffe3cc] px-5 py-3 font-medium text-[#9a3412]"
                            >
                                {submitError}
                            </p>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="inline-flex h-12 items-center justify-center rounded-full border-2 border-[#13254b] px-7 text-lg font-bold text-[#13254b] hover:bg-[#13254b]/5"
                            >
                                Avbryt
                            </button>
                            <button
                                type="submit"
                                className="inline-flex h-12 items-center justify-center rounded-full bg-[#ff7a1a] px-8 text-lg font-bold text-[#13254b] hover:bg-[#f06a0a]"
                            >
                                Spara ändringar
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}

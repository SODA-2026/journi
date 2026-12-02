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
        "w-full rounded-lg border border-[#9fb0aa] bg-white px-4 py-2.5 text-[#1d4237] focus:border-[#235e4f] focus:outline-none focus:ring-2 focus:ring-[#235e4f]/20";
    const labelClass = "text-sm font-medium text-[#1d4237]";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#173c31]/60 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-trip-title"
                onClick={(e) => e.stopPropagation()}
                className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#d6e1d9] bg-white shadow-xl"
            >
                <div className="flex items-start justify-between gap-4 border-b border-[#d6e1d9] bg-[#f8faf7] px-5 py-5 sm:px-6">
                    <div>
                        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-[#526c62]">
                            Resedetaljer
                        </p>
                        <h2
                            id="edit-trip-title"
                            className="text-xl font-bold text-[#1d4237]"
                        >
                            Redigera resa
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Stäng"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#d6e1d9] text-xl text-[#526c62] transition hover:border-[#9fb0aa] hover:text-[#1d4237]"
                    >
                        ×
                    </button>
                </div>

                <div className="px-5 py-5 sm:px-6">
                    {isLoading ? (
                        <p className="text-[#526c62]">Laddar resa...</p>
                    ) : error ? (
                        <p
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            {error}
                        </p>
                    ) : (
                        <form
                            onSubmit={handleSubmit}
                            className="flex flex-col gap-5"
                        >
                            <div className="flex flex-col gap-1.5">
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

                            <div className="grid gap-5 sm:grid-cols-2">
                                <div className="flex flex-col gap-1.5">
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
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor="endDate"
                                        className={labelClass}
                                    >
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
                                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {submitError}
                                </p>
                            )}

                            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#d6e1d9] pt-5">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-lg border border-[#9fb0aa] px-4 py-2 text-sm font-medium text-[#1d4237] transition hover:border-[#235e4f] hover:bg-[#f8faf7]"
                                >
                                    Avbryt
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-lg bg-[#235e4f] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1d4237]"
                                >
                                    Spara ändringar
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}

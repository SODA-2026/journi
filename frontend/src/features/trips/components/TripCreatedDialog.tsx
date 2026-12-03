import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Link } from "react-router";
import paperBackground from "../../../images/backgrounds/pappersark.png";
import type { TripResponse } from "../trips";
import { CompassArrow } from "./RouteIcons";

export function TripCreatedDialog({ trip, onClose }: { trip: TripResponse; onClose: () => void }) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        dialog.showModal();
        return () => dialog.close();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="trip-created-heading"
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
            onClick={event => {
                if (event.target === event.currentTarget) onClose();
            }}
            className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-0 text-[#1d4237] shadow-2xl backdrop:bg-black/60"
        >
            <div className="relative bg-cover p-6 text-center sm:p-8" style={{ backgroundImage: `url(${paperBackground})` }}>
                <button
                    type="button"
                    aria-label="Stäng"
                    onClick={onClose}
                    className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-lg hover:bg-[#e7efea] focus-visible:outline-2 focus-visible:outline-[#235e4f]"
                >
                    <X size={20} aria-hidden="true" />
                </button>
                <h2 id="trip-created-heading" className="break-words px-10 text-xl font-bold">
                    Resan &quot;{trip.title}&quot; har skapats.
                </h2>
                <Link
                    to={`/trips/${trip.id}`}
                    className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#235e4f] px-4 text-base text-white hover:bg-[#1d4237] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#235e4f]"
                >
                    Öppna resan <CompassArrow direction="right" tone="light" />
                </Link>
            </div>
        </dialog>
    );
}

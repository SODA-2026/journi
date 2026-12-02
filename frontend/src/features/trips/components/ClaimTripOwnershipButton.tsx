import { useRef, useState } from "react";
import { ApiError } from "../../../api/ApiClient";
import { claimTripOwnership } from "../TripFetch";

export function ClaimTripOwnershipButton({ tripId, onClaimed }: { tripId: number; onClaimed: () => void }) {
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const inProgress = useRef(false);

    async function claim() {
        if (inProgress.current || !window.confirm("Vill du ta över ägarskapet? Du får ansvar för resans uppgifter och deltagare.")) return;
        inProgress.current = true;
        setPending(true);
        setError("");
        try {
            await claimTripOwnership(tripId);
            onClaimed();
        } catch (err) {
            setError(err instanceof ApiError && err.status === 409 ? err.message : "Kunde inte ta över ägarskapet. Försök igen.");
        } finally {
            inProgress.current = false;
            setPending(false);
        }
    }

    return <div className="mt-4">
        <button
            type="button"
            onClick={claim}
            disabled={pending}
            className="rounded-lg bg-[#6b4526] px-4 py-2 font-medium text-white hover:bg-[#3b2d1a] disabled:opacity-50"
        >{pending ? "Sparar…" : "Ta över ägarskapet"}</button>
        {error && <p role="alert" className="mt-2 text-[#8a2f1f]">{error}</p>}
    </div>;
}

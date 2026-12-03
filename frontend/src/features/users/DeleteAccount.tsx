import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { useAuth } from "../../context/AuthContext";
import {
    deleteMyAccount, getAccountDeletionPreview,
    type AccountDeletionChoice, type AccountDeletionPreview,
} from "./UserFetch";

type DeleteAccountProps = { onCancel: () => void };
const steps = ["Dina resor och meddelanden", "Sammanfattning och bekräftelse"];

export function DeleteAccount({ onCancel }: DeleteAccountProps) {
    const { clearSession } = useAuth();
    const navigate = useNavigate();
    const [preview, setPreview] = useState<AccountDeletionPreview | null>(null);
    const [choices, setChoices] = useState<AccountDeletionChoice[]>([]);
    const [farewell, setFarewell] = useState("");
    const [password, setPassword] = useState("");
    const [step, setStep] = useState(0);
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const [needsRefresh, setNeedsRefresh] = useState(false);
    const [loadVersion, setLoadVersion] = useState(0);
    const requestInProgress = useRef(false);

    useEffect(() => {
        let active = true;
        getAccountDeletionPreview().then(data => {
            if (!active) return;
            setPreview(data);
            setChoices(data.trips.filter(trip => trip.owned && trip.otherParticipants > 0)
                .map(trip => ({ tripId: trip.tripId, action: "KEEP", message: "" })));
            setNeedsRefresh(false);
            setError("");
        }).catch(() => {
            if (active) setError("Kunde inte hämta dina resor. Försök igen.");
        });
        return () => { active = false; };
    }, [loadVersion]);

    function updateChoice(tripId: number, patch: Partial<AccountDeletionChoice>) {
        setChoices(current => current.map(choice => choice.tripId === tripId ? { ...choice, ...patch } : choice));
    }

    function refresh() {
        setPassword("");
        setPreview(null);
        setStep(0);
        setLoadVersion(version => version + 1);
    }

    async function confirmDeletion() {
        if (!preview || !password || requestInProgress.current || needsRefresh) return;
        requestInProgress.current = true;
        setIsDeleting(true);
        setError("");
        try {
            await deleteMyAccount({ password, snapshot: preview.snapshot, trips: choices, farewell });
            setPassword("");
            clearSession();
            navigate("/", { replace: true, state: { accountDeleted: true } });
        } catch (err) {
            setPassword("");
            if (err instanceof ApiError && err.status === 409) {
                setNeedsRefresh(true);
                setError(err.message);
            } else if (err instanceof ApiError && [400, 429].includes(err.status)) {
                setError(err.message);
            } else {
                setError("Kunde inte bekräfta borttagningen. Kontrollera anslutningen. Om kontot redan har tagits bort går det inte att logga in igen.");
            }
        } finally {
            requestInProgress.current = false;
            setIsDeleting(false);
        }
    }

    const owned = preview?.trips.filter(trip => trip.owned) ?? [];
    const participating = preview?.trips.filter(trip => !trip.owned) ?? [];
    const buttonClass = "rounded-lg border border-[#c9b28a] px-4 py-2 font-medium text-[#3b2d1a] hover:bg-[#f0e2c4] disabled:opacity-50";

    return (
        <section aria-label="Ta bort mitt konto" className="mt-6 rounded-2xl border border-[#d9a892] bg-[#faf1dd] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#3b2d1a]">Ta bort mitt konto</h2>
            <p className="mt-2 text-[#77613f]">Kontot tas bort permanent. Gå igenom dina resor och välj vad som ska finnas kvar.</p>
            <p className="mt-4 text-sm font-medium text-[#6b4526]" aria-live="polite">Steg {step + 1} av {steps.length}: {steps[step]}</p>

            {!preview && !error && <p className="mt-4">Laddar dina resor…</p>}
            {preview && <div className="mt-5 space-y-4">
                {!preview.emailAvailable && <p role="status" className="rounded-lg bg-[#f5ecd6] p-4 text-[#7a4f2a]">E-post är inte tillgänglig. Kontot kan tas bort, men bekräftelse och meddelanden kan inte skickas.</p>}
                {step === 0 && <>
                    <h3 className="font-semibold text-[#3b2d1a]">Dina resor</h3>
                    {owned.length === 0 && <p>Du äger inga resor.</p>}
                    {owned.map(trip => {
                        const choice = choices.find(value => value.tripId === trip.tripId);
                        return <fieldset key={trip.tripId} className="rounded-xl border border-[#d8c49e] p-4">
                            <legend className="px-1 font-semibold text-[#3b2d1a]">{trip.title}</legend>
                            {!choice ? <p>Inga andra deltagare. Resan tas bort automatiskt.</p> : <>
                                <p className="mb-3 text-sm text-[#77613f]">{trip.otherParticipants} andra deltagare</p>
                                <label className="flex items-start gap-3">
                                    <input
                                        type="radio"
                                        name={`trip-${trip.tripId}`}
                                        checked={choice.action === "KEEP"}
                                        onChange={() => updateChoice(trip.tripId, { action: "KEEP" })}
                                    />
                                    <span>Behåll för deltagarna — resan blir utan ägare och planeringen kan fortsätta.</span>
                                </label>
                                <label className="mt-3 flex items-start gap-3">
                                    <input
                                        type="radio"
                                        name={`trip-${trip.tripId}`}
                                        checked={choice.action === "DELETE"}
                                        onChange={() => updateChoice(trip.tripId, { action: "DELETE" })}
                                    />
                                    <span>Ta bort för alla — resan och allt innehåll tas bort permanent.</span>
                                </label>
                                <label className="mt-4 block text-sm font-medium" htmlFor={`message-${trip.tripId}`}>Personligt meddelande, valfritt</label>
                                <textarea
                                    id={`message-${trip.tripId}`}
                                    maxLength={500}
                                    value={choice.message}
                                    onChange={event => updateChoice(trip.tripId, { message: event.target.value })}
                                    className="mt-2 w-full rounded-lg border border-[#c9b28a] p-3"
                                    rows={3}
                                />
                                <p className="text-sm text-[#77613f]">{choice.message.length}/500. Skickas endast via e-post, inte i historiken.</p>
                            </>}
                        </fieldset>;
                    })}
                    {participating.length > 0 && <>
                        <h3 className="font-semibold text-[#3b2d1a]">Resor du deltar i</h3>
                        <p>Du lämnar dessa resor. Gemensamt innehåll finns kvar, utom när du är sista deltagaren i en resa utan ägare.</p>
                        <ul className="list-inside list-disc">{participating.map(trip => <li key={trip.tripId}>{trip.title}{trip.ownerless && trip.otherParticipants === 0 ? " — tas bort eftersom du är sista deltagaren" : ""}</li>)}</ul>
                        <label className="block font-medium" htmlFor="account-farewell">Avskedsmeddelande, valfritt</label>
                        <textarea
                            id="account-farewell"
                            value={farewell}
                            maxLength={500}
                            onChange={event => setFarewell(event.target.value)}
                            rows={3}
                            className="w-full rounded-lg border border-[#c9b28a] p-3"
                        />
                        <p className="text-sm text-[#77613f]">{farewell.length}/500. Samma meddelande skickas till kvarvarande deltagare i dessa resor.</p>
                    </>}
                </>}
                {step === 1 && <>
                    <h3 className="font-semibold text-[#3b2d1a]">Så påverkas dina resor</h3>
                    {preview.trips.length === 0 && <p>Du har inga resor att lämna eller ta bort.</p>}
                    <ul className="space-y-3">{preview.trips.map(trip => {
                        const choice = choices.find(value => value.tripId === trip.tripId);
                        return <li key={trip.tripId} className="rounded-lg bg-[#f7ecd6] p-4">
                            <strong>{trip.title}</strong>
                            <p>{trip.owned ? (!choice || choice.action === "DELETE" ? "Tas bort permanent." : `Bevaras för ${trip.otherParticipants} deltagare utan ägare.`) : (trip.ownerless && trip.otherParticipants === 0 ? "Tas bort eftersom du är sista deltagaren." : "Du lämnar resan. Övriga deltagare kan fortsätta planeringen.")}</p>
                            {choice?.message && <p className="mt-2 whitespace-pre-wrap">Meddelande: {choice.message}</p>}
                        </li>;
                    })}</ul>
                    {farewell && participating.length > 0 && <p className="whitespace-pre-wrap">Avskedsmeddelande: {farewell}</p>}
                    <p>Din profilbild, kontouppgifter, tokens och inbjudningar tas bort. I bevarad historik och vid författarskap visas Borttagen användare. Alla dina sessioner avslutas.</p>
                    <p className="text-sm text-[#77613f]">Gå igenom egna anteckningar och beskrivningar innan du fortsätter om du har skrivit personliga uppgifter i texten.</p>
                    <form onSubmit={event => { event.preventDefault(); void confirmDeletion(); }}>
                    <p className="mb-4 font-medium text-[#8a2f1f]">Detta kan inte ångras. Kontot och de resor du valt att radera tas bort permanent.</p>
                    <label htmlFor="delete-account-password" className="block font-medium">Bekräfta med ditt lösenord</label>
                    <input
                        id="delete-account-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                        disabled={isDeleting || needsRefresh}
                        className="mt-2 w-full rounded-lg border border-[#c9b28a] p-3"
                    />
                    <button
                        type="submit"
                        disabled={isDeleting || needsRefresh || !password}
                        className="mt-4 rounded-lg bg-red-700 px-4 py-3 font-medium text-white hover:bg-red-800 disabled:opacity-50"
                    >{isDeleting ? "Tar bort…" : "Ta bort mitt konto permanent"}</button>
                    </form>
                </>}
            </div>}
            {error && <p role="alert" className="mt-4 text-[#8a2f1f]">{error}</p>}
            {(needsRefresh || (!preview && error)) && <button type="button" className={`${buttonClass} mt-3`} onClick={refresh}>Uppdatera sammanfattningen</button>}
            <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" className={buttonClass} disabled={isDeleting} onClick={onCancel}>Avbryt</button>
                {step > 0 && <button
                    type="button"
                    className={buttonClass}
                    disabled={isDeleting}
                    onClick={() => { setPassword(""); setStep(value => value - 1); }}
                >Tillbaka</button>}
                {preview && step === 0 && <button
                    type="button"
                    className="rounded-lg bg-[#6b4526] px-4 py-2 font-medium text-white hover:bg-[#3b2d1a]"
                    onClick={() => setStep(value => value + 1)}
                >Fortsätt</button>}
            </div>
        </section>
    );
}

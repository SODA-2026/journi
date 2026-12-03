import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/ApiClient";
import { inviteUser } from "./InvitationApi";

type InviteUserFormProps = {
    tripId: number;
    onSent?: () => void;
};

export function InviteUserForm({ tripId, onSent }: InviteUserFormProps) {
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    function handleEmailChange(event: React.ChangeEvent<HTMLInputElement>) {
        setEmail(event.target.value);
        setSuccessMessage("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubmitting(true);
        setSubmitError("");
        setSuccessMessage("");

        try {
            await inviteUser(tripId, email.trim());
            setEmail("");
            setSuccessMessage("Inbjudan har skickats.");
            onSent?.();
        } catch (err) {
            const status = err instanceof ApiError ? err.status : 0;

            if (status === 404) {
                setSubmitError("Ingen registrerad användare med den e-postadressen hittades.");
            } else if (status === 409) {
                setSubmitError("Användaren är redan inbjuden eller deltar redan i resan.");
            } else if (status === 400) {
                setSubmitError("Kontrollera e-postadressen. Du kan inte bjuda in dig själv.");
            } else if (status === 403) {
                setSubmitError("Endast resans skapare kan bjuda in användare.");
            } else {
                setSubmitError("Kunde inte skicka inbjudan. Försök igen.");
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="flex flex-col gap-2">
            <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-2 sm:flex-row sm:items-start"
            >
                <label htmlFor={`invite-email-${tripId}`} className="sr-only">
                    E-postadress
                </label>
                <input
                    id={`invite-email-${tripId}`}
                    type="email"
                    required
                    placeholder="E-postadress"
                    value={email}
                    disabled={submitting}
                    onChange={handleEmailChange}
                    className="min-w-0 flex-1 rounded-lg border border-[#c9b28a] bg-[#faf1dd] px-3 py-2 text-sm text-[#3b2d1a] focus:border-[#a9771f] focus:outline-none focus:ring-2 focus:ring-[#a9771f]/25"
                />
                <button
                    type="submit"
                    disabled={submitting}
                    className="shrink-0 rounded-lg bg-[#6b4526] px-3 py-2 text-sm font-medium text-white hover:bg-[#3b2d1a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitting ? "Skickar…" : "Skicka inbjudan"}
                </button>
            </form>
            {successMessage && (
                <p role="status" className="text-sm text-[#3b2d1a]">
                    {successMessage}
                </p>
            )}
            {submitError && (
                <p role="alert" className="text-sm text-[#8a2f1f]">
                    {submitError}
                </p>
            )}
        </div>
    );
}

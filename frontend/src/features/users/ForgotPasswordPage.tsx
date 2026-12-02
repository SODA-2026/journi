import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { requestPasswordReset } from "./PasswordResetApi";

export function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [pending, setPending] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");
    const submitting = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) {
            return;
        }
        submitting.current = true;
        setPending(true);
        setError("");
        try {
            await requestPasswordReset(email.trim());
            setSent(true);
        } catch (err) {
            if (err instanceof ApiError && err.status === 429) {
                setError("För många försök. Vänta en minut och försök igen.");
            } else {
                setError("Kunde inte begära återställning. Försök igen senare.");
            }
        } finally {
            submitting.current = false;
            setPending(false);
        }
    }

    return (
        <section className="min-h-screen bg-canvas px-6 pb-12 pt-40">
            <div className="mx-auto w-full max-w-sm">
                <h1 className="text-center text-2xl font-bold text-ink">Glömt lösenord?</h1>
                <p className="mb-6 mt-2 text-center text-muted/70">Ange din e-postadress för att få en återställningslänk.</p>
                {sent ? (
                    <p role="status" className="text-primary-strong">Om kontot finns skickar vi ett mejl med en återställningslänk. Kontrollera även skräpposten.</p>
                ) : (
                    <form onSubmit={submit}>
                        <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
                            <div className="flex flex-col gap-3">
                                <label htmlFor="reset-email" className="font-medium text-muted/70">E-post</label>
                                <input
                                    id="reset-email" type="email" autoComplete="email" maxLength={255}
                                    value={email} onChange={(event) => setEmail(event.target.value)} required
                                    placeholder="namn@exempel.se"
                                    className="h-12 w-full min-w-0 rounded-[10px] bg-transparent px-4 text-base placeholder:text-muted/40 focus:outline-2 focus:outline-primary"
                                />
                            </div>
                            <button type="submit" className="mt-1 min-h-14 w-full rounded-[10px] bg-primary-strong px-4 py-3 text-lg text-white hover:bg-primary disabled:opacity-50">
                                {pending ? "Skickar…" : "Skicka återställningslänk"}
                            </button>
                        </fieldset>
                    </form>
                )}
                {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
                <p className="mt-4 text-center"><Link to="/login" className="text-primary-strong hover:underline">Tillbaka till inloggning</Link></p>
            </div>
        </section>
    );
}

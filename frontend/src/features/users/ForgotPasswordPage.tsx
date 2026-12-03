import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { requestPasswordReset } from "./PasswordResetApi";
import { AuthShell, authFieldClass } from "../../shared/layout/AuthShell";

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
        <AuthShell>
            <div className="text-center">
                <h1 className="text-3xl font-bold text-[#3b2d1a]">Glömt lösenord?</h1>
                <span className="gold-rule mx-auto mt-3 block" aria-hidden="true" />
                <p className="mb-6 mt-3 text-[#77613f]">Ange din e-postadress för att få en återställningslänk.</p>
            </div>
            {sent ? (
                <p role="status" className="text-[#5a3b26]">Om kontot finns skickar vi ett mejl med en återställningslänk. Kontrollera även skräpposten.</p>
            ) : (
                <form onSubmit={submit}>
                    <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <label htmlFor="reset-email" className="font-semibold text-[#77613f]">E-post</label>
                            <input
                                id="reset-email" type="email" autoComplete="email" maxLength={255}
                                value={email} onChange={(event) => setEmail(event.target.value)} required
                                placeholder="namn@exempel.se"
                                className={authFieldClass}
                            />
                        </div>
                        <button type="submit" className="btn-primary mt-1 h-14 w-full text-lg disabled:opacity-50">
                            {pending ? "Skickar…" : "Skicka återställningslänk"}
                        </button>
                    </fieldset>
                </form>
            )}
            {error && <p role="alert" className="mt-3 text-[#8a2f1f]">{error}</p>}
            <p className="mt-5 border-t border-dashed border-[#c9b28a] pt-4 text-center">
                <Link to="/login" className="font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Tillbaka till inloggning</Link>
            </p>
        </AuthShell>
    );
}

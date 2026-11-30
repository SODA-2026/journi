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
        <section className="mx-auto max-w-md p-6">
            <h1 className="mb-4 text-2xl font-bold">Glömt lösenord?</h1>
            {sent ? (
                <p role="status">Om kontot finns skickar vi ett mejl med en återställningslänk. Kontrollera även skräpposten.</p>
            ) : (
                <form onSubmit={submit} className="flex flex-col gap-3">
                    <label htmlFor="reset-email">E-post</label>
                    <input
                        id="reset-email"
                        type="email"
                        autoComplete="email"
                        maxLength={255}
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        className="rounded border p-2"
                    />
                    <button
                        type="submit"
                        disabled={pending}
                        className="rounded bg-[#235e4f] p-2 text-white disabled:opacity-50"
                    >
                        {pending ? "Skickar…" : "Skicka återställningslänk"}
                    </button>
                </form>
            )}
            {error && <p role="alert">{error}</p>}
            <Link to="/login" className="mt-4 inline-block underline">Tillbaka till inloggning</Link>
        </section>
    );
}

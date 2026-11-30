import { useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { resetPassword } from "./PasswordResetApi";

export function ResetPasswordPage() {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [pending, setPending] = useState(false);
    const [complete, setComplete] = useState(false);
    const [invalidLink, setInvalidLink] = useState(false);
    const [error, setError] = useState("");
    const submitting = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) {
            return;
        }
        setError("");
        if (password.length < 8 || !password.trim()) {
            setError("Lösenordet måste innehålla minst 8 tecken.");
            return;
        }
        if (new TextEncoder().encode(password).length > 72) {
            setError("Lösenordet är för långt.");
            return;
        }
        if (password !== confirmation) {
            setError("Lösenorden matchar inte.");
            return;
        }
        submitting.current = true;
        setPending(true);
        try {
            await resetPassword(token, password);
            setPassword("");
            setConfirmation("");
            setComplete(true);
        } catch (err) {
            if (err instanceof ApiError && err.status === 400) {
                setInvalidLink(true);
            } else if (err instanceof ApiError && err.status === 429) {
                setError("För många försök. Vänta en minut och försök igen.");
            } else {
                setError("Kunde inte spara lösenordet. Försök igen senare.");
            }
        } finally {
            submitting.current = false;
            setPending(false);
        }
    }

    return (
        <section className="mx-auto max-w-md p-6">
            <h1 className="mb-4 text-2xl font-bold">Välj ett nytt lösenord</h1>
            {complete ? (
                <>
                    <p role="status">Ditt lösenord har ändrats. Logga in med ditt nya lösenord.</p>
                    <Link to="/login" className="underline">Logga in</Link>
                </>
            ) : !token || invalidLink ? (
                <>
                    <p role="alert">Länken är ogiltig eller har gått ut.</p>
                    <Link to="/forgot-password" className="underline">Begär en ny länk</Link>
                </>
            ) : (
                <form onSubmit={submit} className="flex flex-col gap-3">
                    <label htmlFor="new-password">Nytt lösenord</label>
                    <input
                        id="new-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        aria-describedby="reset-password-requirements"
                        className="rounded border p-2"
                    />
                    <p id="reset-password-requirements">Lösenordet måste innehålla minst 8 tecken.</p>
                    <label htmlFor="confirm-password">Bekräfta lösenord</label>
                    <input
                        id="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        value={confirmation}
                        onChange={(event) => setConfirmation(event.target.value)}
                        required
                        className="rounded border p-2"
                    />
                    <button
                        type="submit"
                        disabled={pending}
                        className="rounded bg-[#235e4f] p-2 text-white disabled:opacity-50"
                    >
                        {pending ? "Sparar…" : "Spara nytt lösenord"}
                    </button>
                </form>
            )}
            {error && <p role="alert">{error}</p>}
        </section>
    );
}

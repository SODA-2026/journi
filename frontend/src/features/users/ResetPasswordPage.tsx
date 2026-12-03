import { PasswordInput } from "../../shared/components/PasswordInput";
import { useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { resetPassword } from "./PasswordResetApi";
import { AuthShell, authPasswordClass } from "../../shared/layout/AuthShell";

export function ResetPasswordPage() {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [pending, setPending] = useState(false);
    const [passwordsVisible, setPasswordsVisible] = useState(false);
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
        <AuthShell>
            <h1 className="mb-6 text-center text-3xl font-bold text-[#3b2d1a]">Välj ett nytt lösenord</h1>
            <span className="gold-rule mx-auto mb-6 block" aria-hidden="true" />
            {complete ? (
                <>
                    <p role="status" className="text-[#5a3b26]">Ditt lösenord har ändrats. Logga in med ditt nya lösenord.</p>
                    <Link to="/login" className="mt-4 inline-block font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Logga in</Link>
                </>
            ) : !token || invalidLink ? (
                <>
                    <p role="alert" className="mt-3 text-[#8a2f1f]">Länken är ogiltig eller har gått ut.</p>
                    <Link to="/forgot-password" className="mt-4 inline-block font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Begär en ny länk</Link>
                </>
            ) : (
                <form onSubmit={submit} className="flex flex-col gap-4">
                    <label htmlFor="new-password" className="font-semibold text-[#77613f]">Nytt lösenord</label>
                    <PasswordInput visible={passwordsVisible} onToggleVisibility={() => setPasswordsVisible(value => !value)}
                        id="new-password"
                        autoComplete="new-password"
                        minLength={8}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        aria-describedby="reset-password-requirements"
                        className={authPasswordClass}
                    />
                    <p id="reset-password-requirements" className="text-sm text-[#77613f]">Lösenordet måste innehålla minst 8 tecken.</p>
                    <label htmlFor="confirm-password" className="font-semibold text-[#77613f]">Bekräfta lösenord</label>
                    <PasswordInput visible={passwordsVisible} onToggleVisibility={() => setPasswordsVisible(value => !value)}
                        id="confirm-password"
                        autoComplete="new-password"
                        minLength={8}
                        value={confirmation}
                        onChange={(event) => setConfirmation(event.target.value)}
                        required
                        className={authPasswordClass}
                    />
                    <button
                        type="submit"
                        disabled={pending}
                        className="btn-primary mt-1 h-14 w-full text-lg disabled:opacity-50"
                    >
                        {pending ? "Sparar…" : "Spara nytt lösenord"}
                    </button>
                </form>
            )}
            {error && <p role="alert" className="mt-3 text-[#8a2f1f]">{error}</p>}
            <p className="mt-5 border-t border-dashed border-[#c9b28a] pt-4 text-center">
                <Link to="/login" className="font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Tillbaka till inloggning</Link>
            </p>
        </AuthShell>
    );
}

import { PasswordInput } from "../../shared/components/PasswordInput";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { AuthShell, authFieldClass, authPasswordClass } from "../../shared/layout/AuthShell";

interface LoginFormProps {
    isModal?: boolean;
    onClose?: () => void;
    onSwitchToRegister?: () => void;
}

// Prefill the login form from .env.local when running `vite dev`.
const devEmail = import.meta.env.DEV ? import.meta.env.VITE_DEV_EMAIL : "";
const devPassword = import.meta.env.DEV ? import.meta.env.VITE_DEV_PASSWORD : "";

export function LoginForm({ isModal = false, onClose, onSwitchToRegister }: LoginFormProps) {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setPending(true);
        setError("");
        try {
            await login(String(data.get("email")), String(data.get("password")));
            onClose?.();
            navigate("/trips");
        } catch (err) {
            setError(err instanceof TypeError ? "Kunde inte ansluta till servern. Försök igen senare."
                : err instanceof Error ? err.message : "Kunde inte logga in");
        } finally {
            setPending(false);
        }
    }

    const form = (
        <form onSubmit={submit} className="w-full">
            <div className="text-center">
                <h1 className="text-3xl font-bold text-[#3b2d1a]">Logga in</h1>
                <span className="gold-rule mx-auto mt-3 block" aria-hidden="true" />
                <p className="mb-6 mt-3 text-[#77613f]">Ditt nästa äventyr väntar.</p>
            </div>
            <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <label htmlFor="login-email" className="font-semibold text-[#77613f]">E-post</label>
                    <input
                        id="login-email" name="email" type="email" autoComplete="username"
                        defaultValue={devEmail} required placeholder="namn@exempel.se"
                        className={authFieldClass}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <label htmlFor="login-password" className="font-semibold text-[#77613f]">Lösenord</label>
                    <PasswordInput
                        id="login-password" name="password" autoComplete="current-password"
                        defaultValue={devPassword} required placeholder="Ange ditt lösenord"
                        className={authPasswordClass}
                    />
                </div>
                <Link to="/forgot-password" onClick={onClose} className="self-end text-[#5a3b26] hover:text-[#7a5614] hover:underline">Glömt lösenord?</Link>
                <button type="submit" className="btn-primary mt-1 h-14 w-full text-lg disabled:opacity-50">
                    {pending ? "Loggar in…" : "Logga in"}
                </button>
            </fieldset>
            {error && <p role="alert" className="mt-3 text-[#8a2f1f]">{error}</p>}
            <p className="mt-5 border-t border-dashed border-[#c9b28a] pt-4 text-center">
                Inget konto? {onSwitchToRegister ? (
                    <button type="button" onClick={onSwitchToRegister} className="font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Skapa konto</button>
                ) : (
                    <Link to="/register" className="font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Skapa konto</Link>
                )}
            </p>
        </form>
    );

    return isModal
        ? <section className="px-6 py-6 font-corm text-[#3b2d1a] sm:px-10">{form}</section>
        : <AuthShell>{form}</AuthShell>;
}

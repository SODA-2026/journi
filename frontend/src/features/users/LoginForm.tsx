import { PasswordInput } from "../../shared/components/PasswordInput";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";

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
    const labelClass = isModal ? "font-medium text-[#1d4237]" : "font-medium text-muted/70";
    const inputClass = isModal
        ? "border-amber-700/30 bg-white/60 text-[#1d4237] placeholder:text-[#1d4237]"
        : "bg-transparent placeholder:text-muted/40";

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

    return (
        <section className={isModal ? "px-6 py-6 font-corm text-[#1d4237] sm:px-10" : "min-h-screen bg-canvas px-6 pb-12 pt-40"}>
            <form onSubmit={submit} className="mx-auto w-full max-w-sm">
                <h1 className={`text-center font-play text-2xl font-bold text-ink ${isModal ? "mt-2" : ""}`}>Logga in</h1>
                <p className={`mb-6 mt-2 text-center ${isModal ? "text-[#1d4237]" : "text-muted/70"}`}>Ditt nästa äventyr väntar.</p>
                <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
                    <div className="flex flex-col gap-3">
                        <label htmlFor="login-email" className={labelClass}>E-post</label>
                        <input
                            id="login-email" name="email" type="email" autoComplete="username"
                            defaultValue={devEmail} required placeholder="namn@exempel.se"
                            className={`h-12 w-full min-w-0 rounded-[10px] px-4 text-base focus:outline-2 focus:outline-primary ${inputClass}`}
                        />
                    </div>
                    <div className="flex flex-col gap-3">
                        <label htmlFor="login-password" className={labelClass}>Lösenord</label>
                        <PasswordInput
                            id="login-password" name="password" autoComplete="current-password"
                            defaultValue={devPassword} required placeholder="Ange ditt lösenord"
                            className={`h-12 rounded-[10px] px-4 text-base focus:outline-2 focus:outline-primary ${inputClass}`}
                        />
                    </div>
                    <Link to="/forgot-password" onClick={onClose} className={`self-end hover:underline ${isModal ? "text-[#1d4237]" : "text-primary-strong"}`}>Glömt lösenord?</Link>
                    <button type="submit" className={`mt-1 h-14 w-full rounded-[10px] px-4 text-lg text-white disabled:opacity-50 ${isModal ? "bg-[#365f53] hover:bg-[#235e4f]" : "bg-primary-strong hover:bg-primary"}`}>
                        {pending ? "Loggar in…" : "Logga in"}
                    </button>
                </fieldset>
                {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
                <p className="mt-4 text-center">Inget konto? {onSwitchToRegister ? (
                    <button type="button" onClick={onSwitchToRegister} className={`font-medium hover:underline ${isModal ? "text-[#1d4237]" : "text-primary-strong"}`}>Skapa konto</button>
                ) : (
                    <Link to="/register" className="font-medium hover:underline">Skapa konto</Link>
                )}</p>
            </form>
        </section>
    );
}

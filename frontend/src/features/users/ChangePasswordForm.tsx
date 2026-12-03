import { useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { PasswordInput } from "../../shared/components/PasswordInput";
import { changeMyPassword } from "./UserFetch";

const passwordInputClassName =
    "h-12 rounded-[10px] border border-[#c9b28a] bg-transparent px-4 text-base text-[#3b2d1a] placeholder:text-[#a08d6c] focus:outline-2 focus:outline-[#a9771f]";

export function ChangePasswordForm() {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [pending, setPending] = useState(false);
    const [passwordsVisible, setPasswordsVisible] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const submitting = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        setError("");
        setSuccess(false);
        if (newPassword !== confirmPassword) {
            setError("Lösenorden matchar inte.");
            return;
        }
        if (currentPassword === newPassword) {
            setError("Det nya lösenordet måste skilja sig från det nuvarande.");
            return;
        }
        submitting.current = true;
        setPending(true);
        try {
            await changeMyPassword({ currentPassword, newPassword, confirmPassword });
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordsVisible(false);
            setSuccess(true);
        } catch (err) {
            setError(err instanceof ApiError && [400, 429].includes(err.status)
                ? err.message : "Kunde inte ändra lösenordet. Försök igen.");
        } finally {
            submitting.current = false;
            setPending(false);
        }
    }

    const togglePasswordVisibility = () => setPasswordsVisible(visible => !visible);

    return (
        <form onSubmit={submit} className="mx-auto my-4 w-full max-w-sm p-4" aria-label="Ändra lösenord">
            <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
                <div className="flex flex-col gap-3">
                    <label htmlFor="current-password" className="font-medium text-[#77613f]">Nuvarande lösenord</label>
                    <PasswordInput
                        visible={passwordsVisible}
                        onToggleVisibility={togglePasswordVisibility}
                        id="current-password"
                        autoComplete="current-password"
                        required
                        value={currentPassword}
                        onChange={event => setCurrentPassword(event.target.value)}
                        className={passwordInputClassName}
                    />
                </div>
                <div className="flex flex-col gap-3">
                    <label htmlFor="new-password" className="font-medium text-[#77613f]">Nytt lösenord</label>
                    <PasswordInput
                        visible={passwordsVisible}
                        onToggleVisibility={togglePasswordVisibility}
                        id="new-password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        aria-describedby="new-password-requirements"
                        value={newPassword}
                        onChange={event => setNewPassword(event.target.value)}
                        className={passwordInputClassName}
                    />
                    <p id="new-password-requirements" className="text-sm text-[#77613f]">Lösenordet måste innehålla minst 8 tecken.</p>
                </div>
                <div className="flex flex-col gap-3">
                    <label htmlFor="confirm-password" className="font-medium text-[#77613f]">Bekräfta nytt lösenord</label>
                    <PasswordInput
                        visible={passwordsVisible}
                        onToggleVisibility={togglePasswordVisibility}
                        id="confirm-password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        value={confirmPassword}
                        onChange={event => setConfirmPassword(event.target.value)}
                        className={passwordInputClassName}
                    />
                </div>
                <Link to="/forgot-password" className="self-end text-[#5a3b26] hover:underline">Glömt lösenord?</Link>
                <button type="submit" className="mt-1 h-14 w-full rounded-[10px] bg-[#5a3b26] px-4 text-lg text-white hover:bg-[#6b4526] disabled:opacity-50">
                    {pending ? "Sparar…" : "Spara lösenord"}
                </button>
            </fieldset>
            {error && <p role="alert" className="mt-3 text-[#8a2f1f]">{error}</p>}
            {success && <p role="status" className="mt-3 text-[#6b4526]">Ditt lösenord har ändrats.</p>}
        </form>
    );
}

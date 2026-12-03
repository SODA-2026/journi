import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ChevronDown, ChevronRight, KeyRound, LogOut, Mail, Settings } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { DeleteAccount } from "../features/users/DeleteAccount";
import { ProfileCard } from "../features/users/ProfileCard";
import { ChangePasswordForm } from "../features/users/ChangePasswordForm";

export function ProfilePage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [showDeletion, setShowDeletion] = useState(false);
    const settingsRef = useRef<HTMLDetailsElement>(null);
    const [logoutError, setLogoutError] = useState("");
    const [showPasswordForm, setShowPasswordForm] = useState(false);

    function openDeletion() {
        if (settingsRef.current) settingsRef.current.open = false;
        setShowDeletion(true);
    }

    async function signOut() {
        if (isLoggingOut) return;
        setIsLoggingOut(true);
        setLogoutError("");
        try {
            await logout();
            navigate("/", { replace: true });
        } catch {
            setLogoutError("Kunde inte logga ut. Försök igen.");
        } finally {
            setIsLoggingOut(false);
        }
    }

    return (
        <div className="font-corm">
            <ProfileCard key={user?.id} />
            <details
                ref={settingsRef}
                onToggle={event => {
                    if (!event.currentTarget.open) setShowPasswordForm(false);
                }}
                className="paper-panel group mt-6 w-full overflow-hidden rounded-2xl"
            >
                <summary
                    onClick={() => {
                        if (settingsRef.current?.open) setShowDeletion(false);
                    }}
                    className="flex cursor-pointer list-none items-center gap-3 p-6 font-medium text-[#3b2d1a] hover:bg-[#f7ecd6] sm:px-8 [&::-webkit-details-marker]:hidden"
                >
                    <Settings size={20} aria-hidden="true" />
                    <span className="flex-1">Kontoinställningar</span>
                    <ChevronDown size={18} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-6 pb-6 sm:px-8">
                    <div className="flex items-start gap-3 py-5">
                        <Mail size={20} aria-hidden="true" className="mt-1 shrink-0 text-[#77613f]" />
                        <div className="min-w-0">
                            <p className="text-sm text-[#77613f]">E-post</p>
                            <p className="break-all text-lg font-medium text-[#3b2d1a]">{user?.email}</p>
                            <p className="mt-1 text-sm text-[#77613f]">Används för inloggning och inbjudningar. Kan inte ändras här.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setShowPasswordForm(value => showDeletion || !value);
                            setShowDeletion(false);
                        }}
                        aria-expanded={showPasswordForm}
                        aria-controls="change-password"
                        className="mt-3 flex w-full items-center gap-3 rounded-lg p-3 text-left text-[#3b2d1a] hover:bg-[#f0e2c4]"
                    >
                        <KeyRound size={20} aria-hidden="true" />
                        <span className="flex-1">Ändra lösenord</span>
                        <ChevronRight size={18} aria-hidden="true" className={`text-[#77613f] ${showPasswordForm ? "rotate-90" : ""}`} />
                    </button>
                    {showPasswordForm && <div id="change-password"><ChangePasswordForm /></div>}
                    <button
                        type="button"
                        onClick={signOut}
                        disabled={isLoggingOut}
                        className="mt-3 flex w-full items-center gap-3 rounded-lg p-3 text-left text-[#3b2d1a] hover:bg-[#f0e2c4] disabled:opacity-50"
                    >
                        <LogOut size={20} aria-hidden="true" />
                        {isLoggingOut ? "Loggar ut…" : "Logga ut"}
                    </button>
                    <button
                        type="button"
                        onClick={openDeletion}
                        className="mt-4 rounded-lg px-3 py-2 font-medium text-[#8a2f1f] hover:bg-[#f7e3da]"
                    >
                        Ta bort mitt konto
                    </button>
                    {logoutError && (
                        <p role="alert" className="mt-2 text-sm text-[#8a2f1f]">{logoutError}</p>
                    )}
                </div>
            </details>
            {showDeletion && <DeleteAccount onCancel={() => setShowDeletion(false)} />}
        </div>
    );
}

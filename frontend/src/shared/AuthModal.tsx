import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";
import { AddUserForm } from "../features/users/AddUserForm";
import { LoginForm } from "../features/users/LoginForm";
import logo from "../images/icons/journi-icon-logo.png";
import paperBackground from "../images/backgrounds/pappersark.png";

export type AuthMode = "login" | "register";

interface AuthModalProps {
    mode: AuthMode;
    onClose: () => void;
    onModeChange: (mode: AuthMode) => void;
}

export function AuthModal({ mode, onClose, onModeChange }: AuthModalProps) {
    const { pathname } = useLocation();

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }

        window.addEventListener("keydown", closeOnEscape);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", closeOnEscape);
        };
    }, [onClose]);

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onClick={event => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-label={mode === "login" ? "Logga in" : "Skapa konto"}
                className="relative max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-3xl bg-transparent shadow-2xl"
                style={pathname === "/" ? {
                    backgroundImage: `url(${paperBackground})`,
                    backgroundSize: "cover",
                } : {
                    backgroundColor: "var(--color-card)",
                }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Stäng"
                    className="absolute right-4 top-4 z-10 mt-4 text-[#1d4237] transition hover:bg-amber-300 "
                >
                    <span aria-hidden="true" className="text-2xl leading-none">×</span>
                </button>

                {mode === "login" ? (
                    <LoginForm
                        isModal
                        onClose={onClose}
                        onSwitchToRegister={() => onModeChange("register")}
                    />
                ) : (
                    <AddUserForm
                        isModal
                        onClose={onClose}
                        onSwitchToLogin={() => onModeChange("login")}
                    />
                )}
            </section>
        </div>,
        document.body,
    );
}

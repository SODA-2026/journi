import { useState } from "react";
import { Outlet, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { AuthModal, type AuthMode } from "../AuthModal";
import { NavBar } from "../NavBar";

export function PublicLayout() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [authMode, setAuthMode] = useState<AuthMode | null>(null);

    function openExplore() {
        if (user) {
            navigate("/explore");
        } else {
            setAuthMode("login");
        }
    }

    return (
        <>
            <NavBar onOpenAuthModal={setAuthMode} onOpenExplore={openExplore} />
            <Outlet context={{ openExplore }} />
            {authMode && (
                <AuthModal
                    mode={authMode}
                    onClose={() => setAuthMode(null)}
                    onModeChange={setAuthMode}
                />
            )}
        </>
    );
}

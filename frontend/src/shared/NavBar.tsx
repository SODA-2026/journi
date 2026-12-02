import { useAuth } from "../context/AuthContext";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import logo from "../images/icons/journi-icon-logo.png"
import home2 from "../images/icons/home2.png"
import homeColored from "../images/icons/home-colored.png"
import type { AuthMode } from "./AuthModal";

interface NavBarProps {
    onOpenAuthModal: (mode: AuthMode) => void;
    onOpenExplore: () => void;
}

export function NavBar({ onOpenAuthModal, onOpenExplore }: NavBarProps) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    return (
        <header className="absolute inset-x-0 top-0 z-10 bg-linear-to-b from-secondary/95 via-secondary/80 to-secondary/40">
            <nav className="flex items-center justify-between font-corm">
                <div className="flex justify-between">
                    <Link to="/" className="text-3xl font-bold text-card flex items-center p-4 gap-2">
                        <img src={logo} alt="Journi-logo" className="w-20 h-20" />
                        Journi
                    </Link>
                    <div className="ml-15 flex gap-10 items-center p-4 text-xl">
                        <Link to="/" className="flex group items-center border-b border-transparent gap-2 p-2 text-card hover:border-current hover:text-primary">
                            <img src={home2} className="absolute w-6 h-6 group-hover:opacity-0" />
                            <img src={homeColored} className="opacity-0 w-6 h-6 group-hover:opacity-100" />
                            Hem
                        </Link>
                        {user ? (
                            <Link to="/explore" className="border-b border-transparent p-2 text-card hover:border-current hover:text-primary">
                                Utforska
                            </Link>
                        ) : (
                            <button type="button" onClick={onOpenExplore} className="border-b border-transparent p-2 text-card hover:border-current hover:text-primary">
                                Utforska
                            </button>
                        )}
                        <Link to="" className="border-b border-transparent p-2 text-card hover:border-current hover:text-primary">
                            Om Journi
                        </Link>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 mr-10 text-xl">
                    {/* <NavLink to="/trips" end className={navLinkClass}>
                        Mina resor
                    </NavLink> */}
                    {/* <NavLink to="/trips/new" className={navLinkClass}>
                        Skapa resa
                    </NavLink> */}
                    {user ? <button className="text-card hover:text-primary" onClick={() => { logout().then(() => navigate("/")).catch(() => setError("Kunde inte logga ut")); }}>Logga ut ({user.name})</button> : <>
                    <button type="button" onClick={() => onOpenAuthModal("login")} className="border border-card/70 rounded-full px-4 py-2 text-card hover:bg-primary hover:text-white hover:border-primary">Logga in</button>
                    <button type="button" onClick={() => onOpenAuthModal("register")} className="rounded-full border border-primary bg-primary px-4 py-2 text-xl text-white hover:bg-primary-strong">
                        Skapa konto
                    </button>
                    </>}
                    {error && <p role="alert">{error}</p>}
                </div>
                
            </nav>
        </header>
    );
}

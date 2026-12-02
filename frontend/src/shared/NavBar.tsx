import { useAuth } from "../context/AuthContext";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import logo from "../images/icons/journi-icon-logo.png"
import home2 from "../images/icons/home2.png"
import homeColored from "../images/icons/home-colored.png"

function navLinkClass({ isActive }: { isActive: boolean }) {
    return isActive
        ? "rounded-full bg-[#d2a548] px-4 py-2 font-semibold text-[#2e1d13]"
        : "rounded-full border border-[#d2a548]/70 px-4 py-2 text-[#f4e3c0] hover:bg-[#d2a548] hover:text-[#2e1d13]";
}

export function NavBar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState("");
    return (
        <header className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-[#2e1d13]/90 via-[#2e1d13]/55 to-transparent">
            <nav className="flex items-center justify-between font-corm">
                <div className="flex justify-between">
                    <Link to="/" className="flex items-center gap-2 p-4 font-play text-3xl font-bold text-[#f4e3c0]">
                        <img src={logo} alt="Journi-logo" className="h-20 w-20 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]" />
                        Journi
                    </Link>
                    <div className="ml-15 flex items-center gap-10 p-4 text-xl">
                        <Link to="/" className="group flex items-center gap-2 border-b border-transparent p-2 text-[#f4e3c0] hover:border-[#d2a548] hover:text-[#d2a548]">
                            <img src={home2} className="absolute h-6 w-6 group-hover:opacity-0" />
                            <img src={homeColored} className="h-6 w-6 opacity-0 group-hover:opacity-100" />
                            Hem
                        </Link>
                        <Link to="/explore" className="border-b border-transparent p-2 text-[#f4e3c0] hover:border-[#d2a548] hover:text-[#d2a548]">
                            Utforska
                        </Link>
                        <Link to="" className="border-b border-transparent p-2 text-[#f4e3c0] hover:border-[#d2a548] hover:text-[#d2a548]">
                            Om Journi
                        </Link>
                    </div>
                </div>

                <div className="mr-10 flex flex-wrap items-center gap-4 text-xl">
                    {/* <NavLink to="/trips" end className={navLinkClass}>
                        Mina resor
                    </NavLink> */}
                    {/* <NavLink to="/trips/new" className={navLinkClass}>
                        Skapa resa
                    </NavLink> */}
                    {user ? <button className="text-[#f4e3c0] hover:text-[#d2a548]" onClick={() => { logout().then(() => navigate("/")).catch(() => setError("Kunde inte logga ut")); }}>Logga ut ({user.name})</button> : <>
                    <NavLink to="/login" className="rounded-full border border-[#d2a548]/70 px-4 py-2 text-[#f4e3c0] hover:bg-[#d2a548] hover:text-[#2e1d13]">Logga in</NavLink>
                    <NavLink to="/register" className={navLinkClass}>
                        Skapa konto
                    </NavLink>
                    </>}
                    {error && <p role="alert">{error}</p>}
                </div>

            </nav>
        </header>
    );
}

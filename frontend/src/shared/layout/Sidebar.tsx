import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { Compass, LayoutDashboard, Luggage, LogOut, Mail, Plus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { UserAvatar } from "../components/UserAvatar";
import logo from "../../images/icons/journi-icon-logo.png";


interface SidebarProps {
    collapsed: boolean;
    onNavigate?: () => void;
}

const navigationLinks = [
    { to: "/dashboard", label: "Översikt", Icon: LayoutDashboard },
    { to: "/trips", label: "Mina resor", Icon: Luggage },
    { to: "/invitations", label: "Inbjudningar", Icon: Mail },
    { to: "/trips/new", label: "Skapa resa", Icon: Plus },
    { to: "/explore", label: "Utforska", Icon: Compass },
];

export function Sidebar({ collapsed, onNavigate }: SidebarProps) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    // Log out and return to the home page
    async function signOut() {
        setIsLoggingOut(true);
        setLogoutError("");

        try {
            await logout();
            navigate("/");
        } catch {
            setLogoutError("Kunde inte logga ut. Försök igen.");
        } finally {
            setIsLoggingOut(false);
        }
    }

    return (
        <div className="flex h-full flex-col gap-3 p-3">
            {/* App name */}
            <div
                className={`flex items-center gap-3 border-b border-dashed border-[#d2a548]/30 px-1 py-3 ${
                    collapsed ? "justify-center" : ""
                }`}
            >
                <Link
                    to="/dashboard"
                    onClick={onNavigate}
                    aria-label="Journi – översikt"
                    title="Journi"
                    className="flex min-w-0 items-center gap-3"
                >
                    <img
                        src={logo}
                        alt=""
                        aria-hidden="true"
                        className={`shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] ${
                            collapsed ? "h-8 w-8" : "h-10 w-10"
                        }`}
                    />
                    {!collapsed && (
                        <span className="flex min-w-0 flex-col">
                            <span className="font-play text-2xl font-bold leading-none tracking-wide text-[#f4e3c0]">
                                Journi
                            </span>
                            <span className="mt-1 font-corm text-[0.7rem] uppercase tracking-[0.28em] text-[#c9b28a]">
                                Resedagbok
                            </span>
                        </span>
                    )}
                </Link>
            </div>

            {/* Navigation links */}
            <nav aria-label="Huvudnavigation" className="flex flex-col gap-1">
                {navigationLinks.map(({ to, label, Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end
                        onClick={onNavigate}
                        aria-label={label}
                        title={collapsed ? label : undefined}
                        className={({ isActive }) =>
                            `group flex items-center gap-3 rounded-xl p-3 transition ${
                                collapsed ? "justify-center" : ""
                            } ${
                                isActive
                                    ? "bg-[#f4e3c0]/15 text-[#f4e3c0] shadow-[inset_2px_0_0_#d2a548]"
                                    : "text-[#e9d8b6] hover:bg-[#f4e3c0]/10 hover:text-[#f4e3c0]"
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <Icon
                                    size={20}
                                    aria-hidden="true"
                                    className={`shrink-0 ${
                                        isActive
                                            ? "text-[#d2a548]"
                                            : "text-[#c9b28a] group-hover:text-[#f4e3c0]"
                                    }`}
                                />
                                {!collapsed && <span>{label}</span>}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            <div className="mt-auto border-t border-dashed border-[#d2a548]/30 pt-4">
                {/* User profile */}
                <NavLink
                    to="/profile"
                    onClick={onNavigate}
                    aria-label="Min profil"
                    title={collapsed ? "Min profil" : undefined}
                    className={({ isActive }) =>
                        `mb-2 flex items-center gap-3 rounded-xl transition ${
                            collapsed ? "justify-center p-2" : "p-3"
                        } ${
                            isActive
                                ? "bg-[#f4e3c0]/15 text-[#f4e3c0] shadow-[inset_2px_0_0_#d2a548]"
                                : "text-[#e9d8b6] hover:bg-[#f4e3c0]/10 hover:text-[#f4e3c0]"
                        }`
                    }
                >
                    <UserAvatar
                        imageUrl={user?.profileImage ?? null}
                        name={user?.name ?? ""}
                        className={`${collapsed ? "h-7 w-7" : "h-10 w-10"} ring-2 ring-[#d2a548]/40`}
                    />
                    {!collapsed && <span className="truncate">{user?.name}</span>}
                </NavLink>

                {/* Log out */}
                <button
                    type="button"
                    disabled={isLoggingOut}
                    onClick={signOut}
                    aria-label="Logga ut"
                    title={collapsed ? "Logga ut" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl p-3 text-left text-[#e9d8b6] hover:bg-[#f4e3c0]/10 hover:text-[#f4e3c0] disabled:opacity-50 ${
                        collapsed ? "justify-center" : ""
                    }`}
                >
                    <LogOut size={20} aria-hidden="true" className="shrink-0" />
                    {!collapsed && <span>{isLoggingOut ? "Loggar ut…" : "Logga ut"}</span>}
                </button>

                {logoutError && (
                    <p role="alert" className="mt-2 text-sm text-red-200">
                        {logoutError}
                    </p>
                )}
            </div>
        </div>
    );
}

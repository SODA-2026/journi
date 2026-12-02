import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { Compass, LayoutDashboard, Luggage, LogOut, Mail, Moon, Plus, Sun } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { UserAvatar } from "../components/UserAvatar";
import { toggleTheme, useTheme } from "../theme";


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
    const theme = useTheme();
    const isDark = theme === "dark";
    const themeLabel = isDark ? "Ljust läge" : "Mörkt läge";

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
        <div className="flex h-full flex-col gap-6 p-3 pl-5 text-ink">
            {/* App name */}
            <div className="flex items-center justify-between gap-2 px-1 py-3">
                <Link
                    to="/dashboard"
                    onClick={onNavigate}
                    aria-label="Journi – översikt"
                    title="Journi"
                    className="text-2xl font-bold text-primary"
                >
                    {collapsed ? "J" : "Journi"}
                </Link>
            </div>

            {/* Navigation links */}
            <nav aria-label="Huvudnavigation" className="flex flex-col gap-2">
                {navigationLinks.map(({ to, label, Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end
                        onClick={onNavigate}
                        aria-label={label}
                        title={collapsed ? label : undefined}
                        className={({ isActive }) =>
                            `flex items-center gap-3 rounded-xl p-3 ${
                                isActive
                                    ? "bg-primary text-white"
                                    : "text-ink hover:bg-ink/10"
                            }`
                        }
                    >
                        <Icon size={20} aria-hidden="true" className="shrink-0" />
                        {!collapsed && <span>{label}</span>}
                    </NavLink>
                ))}
            </nav>

            <div className="mt-auto border-t border-line/15 pt-4">
                {/* Light / dark mode */}
                <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={isDark ? "Byt till ljust läge" : "Byt till mörkt läge"}
                    title={collapsed ? themeLabel : undefined}
                    className="mb-3 flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-ink/10"
                >
                    {isDark ? (
                        <Sun size={20} aria-hidden="true" className="shrink-0" />
                    ) : (
                        <Moon size={20} aria-hidden="true" className="shrink-0" />
                    )}
                    {!collapsed && <span>{themeLabel}</span>}
                </button>

                {/* User profile */}
                <NavLink
                    to="/profile"
                    onClick={onNavigate}
                    aria-label="Min profil"
                    title={collapsed ? "Min profil" : undefined}
                    className={({ isActive }) =>
                        `mb-3 flex items-center gap-3 rounded-xl ${
                            collapsed ? "justify-center p-2" : "p-3"
                        } ${isActive ? "bg-primary text-white" : "hover:bg-ink/10"}`
                    }
                >
                    <UserAvatar
                        imageUrl={user?.profileImage ?? null}
                        name={user?.name ?? ""}
                        className={collapsed ? "h-7 w-7" : "h-10 w-10"}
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
                    className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-ink/10 disabled:opacity-50"
                >
                    <LogOut size={20} aria-hidden="true" className="shrink-0" />
                    {!collapsed && <span>{isLoggingOut ? "Loggar ut…" : "Logga ut"}</span>}
                </button>

                {logoutError && (
                    <p role="alert" className="mt-2 text-sm text-red-700">
                        {logoutError}
                    </p>
                )}
            </div>
        </div>
    );
}

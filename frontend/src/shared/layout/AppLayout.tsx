import { useEffect, useRef, useState } from "react";
import { Link, Outlet } from "react-router";
import { Menu, X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import logo from "../../images/icons/journi-icon-logo.png";

export function AppLayout() {
    // Desktop sidebar
    const [expanded, setExpanded] = useState(false);

    // Mobile menu
    const dialog = useRef<HTMLDialogElement>(null);

    function closeMenu() {
        dialog.current?.close();
    }

    useEffect(() => {
        const media = window.matchMedia("(min-width: 768px)");
        const onResize = () => {
            if (media.matches) {
                dialog.current?.close();
            }
        };

        media.addEventListener("change", onResize);
        return () => media.removeEventListener("change", onResize);
    }, []);

    return (
        <div className="desk isolate min-h-dvh text-[#3b2d1a]">
            {/* Torn sheet of parchment on the desk behind the page */}
            <div aria-hidden="true" className="parchment-shadow">
                <div className="parchment-sheet" />
                <div className="parchment-rim" />
            </div>
            <a href="#page-content" className="skip-link">
                Hoppa till innehåll
            </a>

            {/* Desktop navigation */}
            <aside
                aria-label="Sidomeny"
                data-expanded={expanded}
                onMouseEnter={() => setExpanded(true)}
                onMouseLeave={() => setExpanded(false)}
                onFocus={() => setExpanded(true)}
                onBlur={event => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                        setExpanded(false);
                    }
                }}
                className="fixed inset-y-0 left-0 z-20 hidden w-[68px] border-r border-gold-bright/30 bg-gradient-to-b from-[#4a3020] via-[#3a2618] to-[#2e1d13] text-cream shadow-[0_0_40px_rgba(46,29,19,0.35)] transition-[width] duration-200 data-[expanded=true]:w-[248px] md:block"
            >
                <Sidebar collapsed={!expanded} />
            </aside>

            {/* Mobile navigation */}
            <header className="flex items-center gap-3 border-b border-gold-bright/30 bg-[#3a2618] px-4 py-3 text-cream md:hidden">
                <button
                    type="button"
                    aria-label="Öppna navigation"
                    aria-haspopup="dialog"
                    onClick={() => dialog.current?.showModal()}
                    className="rounded-lg p-2 hover:bg-cream/10"
                >
                    <Menu />
                </button>
                <Link
                    to="/dashboard"
                    aria-label="Journi – översikt"
                    className="flex items-center gap-2"
                >
                    <img
                        src={logo}
                        alt=""
                        aria-hidden="true"
                        className="h-9 w-9 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
                    />
                    <span className="font-play text-xl font-bold tracking-wide">Journi</span>
                </Link>
            </header>

            <dialog
                ref={dialog}
                aria-label="Navigation"
                onClick={event => {
                    if (event.target === event.currentTarget) {
                        closeMenu();
                    }
                }}
                className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-cream open:flex backdrop:bg-[#2e1d13]/60 md:open:hidden"
            >
                <div className="flex h-full w-[min(85vw,300px)] flex-col bg-gradient-to-b from-[#4a3020] via-[#3a2618] to-[#2e1d13]">
                    <button
                        type="button"
                        onClick={closeMenu}
                        aria-label="Stäng navigation"
                        className="m-3 self-end rounded-lg p-2 hover:bg-cream/10"
                    >
                        <X />
                    </button>
                    <Sidebar collapsed={false} onNavigate={closeMenu} />
                </div>
            </dialog>

            {/* Shared page content */}
            <div className="relative md:pl-[68px]">
                <main
                    id="page-content"
                    tabIndex={-1}
                    className="mx-auto max-w-6xl px-4 py-8 font-corm sm:px-8 lg:py-12"
                >
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

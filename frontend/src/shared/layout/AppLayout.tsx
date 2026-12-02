import { useEffect, useRef, useState } from "react";
import { Outlet } from "react-router";
import { Menu, X } from "lucide-react";
import paperBackground from "../../images/backgrounds/pappersark.png";
import { Sidebar } from "./Sidebar";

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
        <div className="relative isolate min-h-dvh bg-[#f4f7f3] text-[#1d4237]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <img src={paperBackground} alt="" className="size-full scale-125 object-cover object-center opacity-60" />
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
                className="fixed inset-y-0 left-0 z-20 hidden w-[68px] bg-transparent text-[#1d4237] transition-[width] duration-200 data-[expanded=true]:w-[248px] md:block"
            >
                <Sidebar collapsed={!expanded} />
            </aside>

            {/* Mobile navigation */}
            <header className="flex items-center gap-4 border-b border-[#d6e1d9] bg-white px-4 py-3 md:hidden">
                <button
                    type="button"
                    aria-label="Öppna navigation"
                    aria-haspopup="dialog"
                    onClick={() => dialog.current?.showModal()}
                    className="rounded-lg p-2"
                >
                    <Menu />
                </button>
                <span className="text-xl font-bold">Journi</span>
            </header>

            <dialog
                ref={dialog}
                aria-label="Navigation"
                onClick={event => {
                    if (event.target === event.currentTarget) {
                        closeMenu();
                    }
                }}
                className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-[#1d4237] open:flex backdrop:bg-white/40 backdrop:backdrop-blur-sm md:open:hidden"
            >
                <div className="flex h-full w-[min(85vw,300px)] flex-col bg-transparent">
                    <button
                        type="button"
                        onClick={closeMenu}
                        aria-label="Stäng navigation"
                        className="m-3 self-end rounded-lg p-2 hover:bg-[#235e4f]/10"
                    >
                        <X />
                    </button>
                    <Sidebar collapsed={false} onNavigate={closeMenu} />
                </div>
            </dialog>

            {/* Shared page content */}
            <div className="md:pl-[68px]">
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

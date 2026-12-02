import { useEffect, useRef } from "react";
import { Outlet } from "react-router";
import { Menu, X } from "lucide-react";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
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
        <div className="min-h-dvh bg-canvas text-ink">
            <a href="#page-content" className="skip-link">
                Hoppa till innehåll
            </a>

            {/* Desktop navigation – always expanded */}
            <aside
                aria-label="Sidomeny"
                className="fixed inset-y-0 left-0 z-20 hidden w-[248px] border-r border-line/10 bg-card text-ink md:block"
            >
                <Sidebar collapsed={false} />
            </aside>

            {/* Mobile navigation */}
            <header className="flex items-center gap-4 border-b border-line/10 bg-card px-4 py-3 text-ink md:hidden">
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
                className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-ink open:flex backdrop:bg-black/40 md:open:hidden"
            >
                <div className="flex h-full w-[min(85vw,300px)] flex-col border-r border-line/10 bg-card">
                    <button
                        type="button"
                        onClick={closeMenu}
                        aria-label="Stäng navigation"
                        className="m-3 self-end rounded-lg p-2 hover:bg-card/10"
                    >
                        <X />
                    </button>
                    <Sidebar collapsed={false} onNavigate={closeMenu} />
                </div>
            </dialog>

            {/* Shared page content */}
            <div className="md:pl-[248px]">
                <main
                    id="page-content"
                    tabIndex={-1}
                    className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-12"
                >
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

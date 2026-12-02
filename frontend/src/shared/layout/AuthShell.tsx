import type { ReactNode } from "react";
import { Link } from "react-router";
import compass from "../../images/icons/kompassikon.png";

export const authFieldClass =
    "h-12 w-full min-w-0 rounded-[10px] border border-[#c9b28a] bg-[#faf1dd] px-4 text-base text-[#3b2d1a] placeholder:text-[#a08d6c] focus:border-[#a9771f] focus:outline-2 focus:outline-[#a9771f]/30";

export const authPasswordClass =
    "h-12 w-full min-w-0 rounded-[10px] border border-[#c9b28a] bg-[#faf1dd] pl-4 text-base text-[#3b2d1a] placeholder:text-[#a08d6c] focus:border-[#a9771f] focus:outline-2 focus:outline-[#a9771f]/30";

export function AuthShell({ children }: { children: ReactNode }) {
    return (
        <section className="desk relative isolate min-h-screen px-4 pb-16 pt-28 sm:pt-36">
            {/* Torn sheet of parchment on the desk behind the page */}
            <div aria-hidden="true" className="parchment-shadow">
                <div className="parchment-sheet" />
                <div className="parchment-rim" />
            </div>

            <div className="mx-auto w-full max-w-md">
                <Link
                    to="/"
                    className="mx-auto mb-6 flex w-max items-center gap-3"
                    aria-label="Journi – startsida"
                >
                    <img
                        src={compass}
                        alt=""
                        aria-hidden="true"
                        className="h-16 w-16 drop-shadow-[0_2px_4px_rgba(59,45,26,0.25)]"
                    />
                    <span className="font-play text-3xl font-bold text-[#3b2d1a]">Journi</span>
                </Link>

                <div className="paper-panel-strong rounded-2xl p-6 sm:p-8">
                    {children}
                </div>

                <p className="mt-5 text-center font-corm text-sm text-[#77613f]">
                    Upptäck Skandinavien, en resa i taget.
                </p>
            </div>
        </section>
    );
}

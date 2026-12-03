import type { ReactNode } from "react";
import { TravelHeaderArtwork } from "./components/TravelHeaderArtwork";

interface PageHeaderProps {
    title: string;
    description?: string;
    actions?: ReactNode;
    artwork?: ReactNode;
    className?: string;
}

export function PageHeader({ title, description, actions, artwork = <TravelHeaderArtwork />, className = "" }: PageHeaderProps) {
    return (
        <header className={`relative mb-8 flex min-h-28 items-start justify-between gap-4 overflow-hidden rounded-3xl py-3 lg:py-6 ${className}`}>
            {artwork && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                    {artwork}
                </div>
            )}
            <div className="relative z-10 min-w-0">
                <h1 className="text-3xl leading-tight font-bold tracking-tight text-[#3b2d1a] sm:text-4xl">{title}</h1>
                <span className="gold-rule mt-3 block" aria-hidden="true" />
                {description && (
                    <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#77613f] sm:text-lg">{description}</p>
                )}
            </div>
            {actions && <div className="relative z-10 shrink-0">{actions}</div>}
        </header>
    );
}

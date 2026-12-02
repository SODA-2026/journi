import type { ReactNode } from "react";
import compass from "../images/icons/kompassikon.png";

interface PageHeaderProps {
    title: string;
    description?: string;
    actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
    return (
        <header className="relative mb-8 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
                <img
                    src={compass}
                    alt=""
                    aria-hidden="true"
                    className="mt-1 hidden h-12 w-12 shrink-0 opacity-90 sm:block"
                />
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[#3b2d1a] sm:text-4xl">
                        {title}
                    </h1>
                    <span className="gold-rule mt-3 block" aria-hidden="true" />
                    {description && (
                        <p className="mt-3 max-w-2xl text-[#77613f] sm:text-lg">{description}</p>
                    )}
                </div>
            </div>

            {actions}
        </header>
    );
}

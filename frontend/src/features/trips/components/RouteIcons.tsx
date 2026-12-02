type CompassArrowProps = {
    direction: "up" | "down";
    className?: string;
};

export function CompassArrow({ direction, className = "h-5 w-5" }: CompassArrowProps) {
    return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
            <g transform={direction === "down" ? "rotate(180 16 16)" : undefined}>
                <path d="M16 3L24 26L16 21L8 26Z" fill="#235e4f" />
                <path d="M16 3L16 21L24 26Z" fill="#b9a16c" />
            </g>
        </svg>
    );
}

export function RemoveRouteIcon() {
    return (
        <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
            <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <path d="M12 12L20 20M20 12L12 20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    );
}

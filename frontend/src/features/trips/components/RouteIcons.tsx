type CompassArrowProps = {
    direction: "up" | "down" | "right" | "left";
    tone?: "default" | "light";
    className?: string;
};

const compassRotation = { up: 0, down: 180, right: 90, left: 270 };

export function CompassArrow({ direction, tone = "default", className = "h-5 w-5" }: CompassArrowProps) {
    return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
            <g transform={`rotate(${compassRotation[direction]} 16 16)`}>
                <path d="M16 3L24 26L16 21L8 26Z" fill={tone === "light" ? "#fff" : "#235e4f"} />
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

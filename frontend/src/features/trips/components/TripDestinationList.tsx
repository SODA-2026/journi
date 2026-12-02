import { CompassArrow, RemoveRouteIcon } from "./RouteIcons";

export type TripFormDestination = {
    countryId: number;
    cityId: number;
    countryName: string;
    cityName: string;
};

type TripDestinationListProps = {
    destinations: TripFormDestination[];
    onMove: (index: number, direction: -1 | 1) => void;
    onRemove: (cityId: number) => void;
    onExplore: (destination: TripFormDestination, trigger: HTMLButtonElement) => void;
};

const iconButtonClass = "rounded-full p-1.5 transition-colors hover:bg-[#e5eedc] disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-transparent";

export function TripDestinationList({ destinations, onMove, onRemove, onExplore }: TripDestinationListProps) {
    if (destinations.length === 0) return null;

    return (
        <ol aria-label="Resplan" className="mt-4 flex flex-col gap-3">
            {destinations.map((destination, index) => (
                <li key={destination.cityId}
                    className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-[#9fb0aa] bg-white py-0.5 pl-3 pr-2 sm:flex-nowrap">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e7efea] text-sm font-semibold text-[#1d4237]">{index + 1}.</span>
                    <span className="min-w-0 flex-1 break-words font-medium">
                        <button
                            type="button"
                            className="rounded-sm text-left text-[#235e4f] underline underline-offset-2 hover:text-[#134c38] focus-visible:outline-2 focus-visible:outline-offset-2"
                            onClick={event => onExplore(destination, event.currentTarget)}
                        >
                            {destination.cityName}
                        </button>, {destination.countryName}
                    </span>
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                        <button type="button" className={iconButtonClass} disabled={index === 0}
                            onClick={() => onMove(index, -1)} aria-label="Flytta upp"><CompassArrow direction="up" /></button>
                        <button type="button" className={iconButtonClass} disabled={index === destinations.length - 1}
                            onClick={() => onMove(index, 1)} aria-label="Flytta ner"><CompassArrow direction="down" /></button>
                        <button type="button" className="rounded-full p-1.5 text-[#ab8060] transition-colors hover:bg-[#f4eae3] hover:text-[#b44b40]"
                            onClick={() => onRemove(destination.cityId)} aria-label="Ta bort"><RemoveRouteIcon /></button>
                    </div>
                </li>
            ))}
        </ol>
    );
}

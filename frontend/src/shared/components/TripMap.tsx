import { useEffect, useMemo, useId } from "react";
import { divIcon, type LatLngTuple } from "leaflet";
import { ArrowRight, Map as MapIcon, MapPin } from "lucide-react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type TripMapStop = {
    id: number | string;
    name: string;
    coordinates?: LatLngTuple;
};

const europeCenter: LatLngTuple = [53, 14];
const europeBounds: [LatLngTuple, LatLngTuple] = [[35, -12], [71, 34]];
const europeZoom = 4;
const routeColor = "#6b4526";
const attribution = [
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    '<a href="https://www.geonames.org/">GeoNames</a>',
].join(" · ");

function stopIcon(number: number, name: string) {
    const badge = document.createElement("span");
    badge.className = "inline-flex h-8 w-max items-center gap-1.5 rounded-full bg-[#faf1dd] pr-2.5 text-[#3a2618] shadow-md";
    badge.setAttribute("aria-hidden", "true");

    const numberLabel = document.createElement("span");
    numberLabel.className = "flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-[#faf1dd] bg-[#5a3b26] text-sm font-bold text-[#f4e3c0]";
    numberLabel.textContent = String(number);

    const cityLabel = document.createElement("span");
    cityLabel.className = "max-w-24 truncate text-xs font-bold sm:text-sm";
    cityLabel.textContent = name;

    badge.append(numberLabel, cityLabel);
    return divIcon({ className: "", html: badge, iconSize: [32, 32] });
}

function RouteViewport({ positions }: { positions: LatLngTuple[] }) {
    const map = useMap();

    useEffect(() => {
        if (typeof ResizeObserver === "undefined") return;

        const observer = new ResizeObserver(() => {
            map.invalidateSize();
        });

        observer.observe(map.getContainer());

        return () => observer.disconnect();
    }, [map]);

    useEffect(() => {
        if (positions.length === 0) {
            map.fitBounds(europeBounds, { padding: [12, 12], maxZoom: europeZoom });
        } else if (positions.length === 1) {
            map.setView(positions[0], 10);
        } else {
            map.fitBounds(positions, {
                paddingTopLeft: [32, 32],
                paddingBottomRight: [140, 32],
                maxZoom: 10,
            });
        }
    }, [map, positions]);

    return null;
}

export function TripMap({ stops, title = "Din resrutt", description }: {
    stops: TripMapStop[];
    title?: string;
    description?: string;
}) {
    const headingId = useId();
    const { markers, positions, segments } = useMemo(() => {
        const markers = stops.flatMap((stop, index) => {
            if (!stop.coordinates) return [];

            const number = index + 1;
            const label = `${number}. ${stop.name}`;
            const icon = stopIcon(number, stop.name);
            return [{ id: stop.id, position: stop.coordinates, label, icon }];
        });

        const segments = stops.flatMap((stop, index) => {
            const next = stops[index + 1]?.coordinates;
            return stop.coordinates && next ? [[stop.coordinates, next]] : [];
        });

        return { markers, positions: markers.map(marker => marker.position), segments };
    }, [stops]);

    return (
        <section
            aria-labelledby={headingId}
            className="flex flex-1 flex-col min-w-0 rounded-3xl border border-[#d8c49e] bg-[#faf1dd]/80 p-4 sm:p-5"
        >
            <header className="mb-4 flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#f0e2c4] text-[#4a3020]">
                    <MapIcon size={24} aria-hidden="true" />
                </span>
                <div>
                    <h2 id={headingId} className="text-xl font-bold text-[#4a3020]">{title}</h2>
                    {description && <p className="mt-1 text-sm text-[#77613f]">{description}</p>}
                </div>
            </header>
            <MapContainer
                center={europeCenter}
                zoom={europeZoom}
                scrollWheelZoom={false}
                className="isolate z-0 h-72 w-full rounded-2xl bg-[#f0e2c4] sm:h-96 lg:h-auto lg:min-h-[530px] lg:flex-1"
            >
                <TileLayer
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution={attribution}
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="saturate-[.65] brightness-[1.04]"
                    maxZoom={19}
                />
                <RouteViewport positions={positions} />
                {segments.length > 0 && (
                    <Polyline positions={segments} pathOptions={{ color: routeColor, weight: 3, dashArray: "6 8" }} />
                )}
                {markers.map(marker => (
                    <Marker key={`${marker.id}:${marker.label}`} position={marker.position} icon={marker.icon} title={marker.label} />
                ))}
            </MapContainer>
            {stops.length > 0 && (
                <div className="mt-4 overflow-x-auto rounded-2xl bg-[#f0e2c4] px-4 py-3">
                    <ol aria-label="Resruttens stopp" className="flex w-max min-w-full items-center justify-center gap-3 text-sm font-semibold text-[#4a3020] sm:gap-5">
                        {stops.map((stop, index) => (
                            <li key={stop.id} className="flex items-center gap-2 whitespace-nowrap">
                                {index > 0 && <ArrowRight size={17} className="mr-1" aria-hidden="true" />}
                                <MapPin size={17} aria-hidden="true" />
                                {stop.name}
                            </li>
                        ))}
                    </ol>
                </div>
            )}
            {markers.length < stops.length && (
                <p className="mt-3 text-sm text-[#77613f]" role="status">
                    Koordinater saknas för några av dina destinationer.
                </p>
            )}
        </section>
    );
}

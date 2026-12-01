import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { ArrowUpRight, Check, ChevronDown, Compass } from "lucide-react";
import type { City } from "./destination";

type CitySelectProps = {
    cities: City[];
    value: number;
    disabled: boolean;
    loading: boolean;
    onChange: (cityId: number) => void;
};

export function CitySelect({ cities, value, disabled, loading, onChange }: CitySelectProps) {
    const [open, setOpen] = useState(false);
    const [preview, setPreview] = useState<{ cityId: number; top: number } | null>(null);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const selectedCity = cities.find(city => city.id === value);
    const previewCity = cities.find(city => city.id === preview?.cityId);

    function showPreview(cityId: number, element: HTMLButtonElement) {
        const top = element.getBoundingClientRect().top - (list.current?.getBoundingClientRect().top ?? 0);
        setPreview({ cityId, top });
    }

    useEffect(() => {
        if (!open) return;
        const selected = list.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
        (selected ?? list.current?.querySelector<HTMLButtonElement>("button"))?.focus();
        function closeOutside(event: PointerEvent) {
            if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
        }
        document.addEventListener("pointerdown", closeOutside);
        return () => document.removeEventListener("pointerdown", closeOutside);
    }, [open, loading]);

    function closeAndFocus() {
        setOpen(false);
        trigger.current?.focus();
    }

    return (
        <div ref={root} className="relative min-w-0"
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
            onKeyDown={event => {
                if (event.key === "Escape" && open) {
                    event.preventDefault();
                    closeAndFocus();
                    return;
                }
                if (!open || !(event.target instanceof HTMLButtonElement) || !event.target.hasAttribute("data-city-option")) {
                    return;
                }
                const buttons = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
                const index = buttons.indexOf(event.target);
                let next: number;
                switch (event.key) {
                    case "ArrowDown":
                        next = (index + 1) % buttons.length;
                        break;
                    case "ArrowUp":
                        next = (index - 1 + buttons.length) % buttons.length;
                        break;
                    case "Home":
                        next = 0;
                        break;
                    case "End":
                        next = buttons.length - 1;
                        break;
                    default:
                        return;
                }
                event.preventDefault();
                buttons[next]?.focus();
            }}>
            <button ref={trigger} id="city" type="button" disabled={disabled}
                aria-expanded={open} aria-haspopup="dialog" aria-controls="city-options"
                onClick={() => setOpen(current => !current)}
                onKeyDown={event => {
                    if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setOpen(true);
                    }
                }}
                className="flex h-12 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[#d6ddd5] bg-white px-3 text-left text-base text-[#1d4237] focus-visible:outline-2 focus-visible:outline-[#235e4f] disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400">
                <span className="truncate">{selectedCity?.name ?? "Välj stad"}</span>
                <ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && <div id="city-options" role="dialog" aria-label="Välj stad"
                className="absolute left-0 top-full z-30 mt-2 w-full rounded-2xl border border-[#d6ddd5] bg-white shadow-xl">
                <ul ref={list} aria-label="Städer" onScroll={() => setPreview(null)} className="max-h-64 overflow-y-auto p-2">
                    {loading && <li className="p-3 text-sm text-[#526c62]">Laddar städer…</li>}
                    {!loading && cities.length === 0 && <li className="p-3 text-sm text-[#526c62]">Inga städer att visa.</li>}
                    {cities.map(city => <li key={city.id}>
                        <button type="button" data-city-option aria-pressed={value === city.id}
                            onMouseEnter={event => showPreview(city.id, event.currentTarget)} onFocus={event => showPreview(city.id, event.currentTarget)}
                            onClick={() => { onChange(city.id); closeAndFocus(); }}
                            className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-base text-[#1d4237] hover:bg-[#e8f0dd] focus:bg-[#e8f0dd] focus:outline-none ${previewCity?.id === city.id ? "bg-[#f0f5e9]" : ""}`}>
                            {city.name} {value === city.id && <Check size={17} aria-hidden="true" />}
                        </button>
                    </li>)}
                </ul>
                {previewCity && preview && (
                    <div className="px-2 pb-2 xl:absolute xl:left-full xl:top-[var(--city-preview-top)] xl:px-0 xl:pb-0 xl:pl-2"
                        style={{ "--city-preview-top": `${preview.top}px` } as CSSProperties}>
                        <Link to={`/cities/${previewCity.id}`} target="_blank" rel="noopener noreferrer"
                            className="inline-flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d6ddd5] bg-[#edf3e5] px-4 py-2 font-medium text-[#134c38] shadow-sm hover:bg-[#e0ecd4] focus-visible:outline-2 focus-visible:outline-[#235e4f] xl:w-auto">
                            <Compass size={18} aria-hidden="true" /> Utforska {previewCity.name} <ArrowUpRight size={17} aria-hidden="true" />
                        </Link>
                    </div>
                )}
            </div>}
        </div>
    );
}

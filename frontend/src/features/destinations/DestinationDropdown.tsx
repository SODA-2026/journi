import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Compass } from "lucide-react";
type DestinationOption = { id: number; name: string };

type DestinationDropdownProps<Option extends DestinationOption> = {
    id: string;
    placeholder: string;
    options: Option[];
    value: number;
    disabled?: boolean;
    loading: boolean;
    loadingText: string;
    emptyText: string;
    onChange: (id: number) => void;
    onExplore?: (option: Option) => void;
};

export function DestinationDropdown<Option extends DestinationOption>({
    id, placeholder, options, value, disabled, loading, loadingText, emptyText, onChange, onExplore,
}: DestinationDropdownProps<Option>) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const selectedOption = options.find(option => option.id === value);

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
                if (!open || !(event.target instanceof HTMLButtonElement) || !event.target.hasAttribute("data-destination-option")) {
                    return;
                }
                const buttons = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-destination-option]") ?? []);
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
            <button ref={trigger} id={id} type="button" disabled={disabled}
                aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? `${id}-options` : undefined}
                onClick={() => setOpen(current => !current)}
                onKeyDown={event => {
                    if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setOpen(true);
                    }
                }}
                className="flex h-12 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[#d6ddd5] bg-white px-3 text-left text-base text-[#1d4237] focus-visible:outline-2 focus-visible:outline-[#235e4f] disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400">
                <span className="truncate">{selectedOption?.name ?? placeholder}</span>
                <ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && <div id={`${id}-options`} role="dialog" aria-label={placeholder}
                className="absolute left-0 top-full z-30 mt-2 w-full rounded-2xl border border-[#d6ddd5] bg-white shadow-xl">
                <ul ref={list} className="max-h-64 overflow-y-auto p-2">
                    {loading && <li className="p-3 text-sm text-[#526c62]">{loadingText}</li>}
                    {!loading && options.length === 0 && <li className="p-3 text-sm text-[#526c62]">{emptyText}</li>}
                    {options.map(option => (
                        <li key={option.id} className="group flex items-center gap-1">
                            <button type="button" data-destination-option aria-pressed={value === option.id}
                                onClick={() => { onChange(option.id); closeAndFocus(); }}
                                className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-base text-[#1d4237] hover:bg-[#e8f0dd] focus:bg-[#e8f0dd] focus:outline-none">
                                <span className="min-w-0 wrap-anywhere">{option.name}</span>
                                {value === option.id && <Check size={17} className="shrink-0" aria-hidden="true" />}
                            </button>
                            {onExplore && (
                                <button
                                    type="button"
                                    aria-label={`Utforska ${option.name}`}
                                    title={`Utforska ${option.name}`}
                                    onClick={() => { closeAndFocus(); onExplore(option); }}
                                    className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#d6ddd5] bg-[#edf3e5] px-2 text-sm font-medium text-[#134c38] hover:bg-[#e0ecd4] focus-visible:outline-2 focus-visible:outline-[#235e4f] xl:[@media(hover:hover)_and_(pointer:fine)]:group-[:not(:hover):not(:focus-within)]:opacity-0"
                                >
                                    <Compass size={18} aria-hidden="true" />
                                    <span className="sm:hidden">Utforska</span>
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            </div>}
        </div>
    );
}

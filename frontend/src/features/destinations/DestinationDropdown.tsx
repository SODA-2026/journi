import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { ChevronDown, Compass } from "lucide-react";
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
    const openedWithKeyboard = useRef(false);
    const restoreTriggerFocus = useRef(false);
    const selectedOption = options.find(option => option.id === value);

    useEffect(() => {
        if (!open) {
            if (restoreTriggerFocus.current) {
                restoreTriggerFocus.current = false;
                trigger.current?.focus();
            }
            return;
        }
        if (openedWithKeyboard.current) focusOption();

        function closeOutside(event: PointerEvent) {
            if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
        }
        document.addEventListener("pointerdown", closeOutside);
        return () => document.removeEventListener("pointerdown", closeOutside);
    }, [open, loading]);

    function focusOption() {
        const selected = list.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
        (selected ?? list.current?.querySelector<HTMLButtonElement>("[data-destination-option]"))?.focus();
    }

    function closeAndFocus() {
        restoreTriggerFocus.current = true;
        setOpen(false);
    }

    function handleBlur(event: FocusEvent<HTMLDivElement>) {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }

    function handleTriggerClick(event: MouseEvent<HTMLButtonElement>) {
        openedWithKeyboard.current = event.detail === 0;
        setOpen(current => !current);
    }

    function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        if (event.key !== "ArrowDown") return;
        event.preventDefault();
        openedWithKeyboard.current = true;
        if (open) focusOption();
        else setOpen(true);
    }

    function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (!open) return;
        if (event.key === "Escape") {
            event.preventDefault();
            closeAndFocus();
            return;
        }

        if (!(event.target instanceof HTMLButtonElement) || !event.target.hasAttribute("data-destination-option")) return;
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
    }

    return (
        <div ref={root} className="relative min-w-0"
            onBlur={handleBlur} onKeyDown={handleMenuKeyDown}>
            <button ref={trigger} id={id} type="button" disabled={disabled}
                aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? `${id}-options` : undefined}
                onClick={handleTriggerClick} onKeyDown={handleTriggerKeyDown}
                className="flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#235e4f] bg-white px-4 text-left text-base font-normal text-[#1d4237] focus-visible:outline-2 focus-visible:outline-[#235e4f] disabled:cursor-not-allowed disabled:opacity-40">
                <span className="truncate">{selectedOption?.name ?? placeholder}</span>
                <ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && <div id={`${id}-options`} role="dialog" aria-label={placeholder}
                className="absolute left-0 top-full z-30 mt-2 w-full rounded-lg border border-[#235e4f] bg-white shadow-lg">
                <ul ref={list} className="max-h-64 overflow-y-auto p-2">
                    {loading && <li className="p-3 text-sm text-[#526c62]">{loadingText}</li>}
                    {!loading && options.length === 0 && <li className="p-3 text-sm text-[#526c62]">{emptyText}</li>}
                    {options.map(option => (
                        <li key={option.id} className="group flex items-center gap-1">
                            <button type="button" data-destination-option aria-pressed={value === option.id}
                                onClick={() => { onChange(option.id); closeAndFocus(); }}
                                className="flex min-h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-4 py-2 text-left text-base font-normal text-[#1d4237] hover:bg-[#e7efea] focus:bg-[#e7efea] focus:outline-none">
                                <span className="min-w-0 wrap-anywhere">{option.name}</span>
                            </button>
                            {onExplore && (
                                <button
                                    type="button"
                                    aria-label={`Utforska ${option.name}`}
                                    title={`Utforska ${option.name}`}
                                    onClick={() => { closeAndFocus(); onExplore(option); }}
                                    className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#235e4f] bg-white px-2 text-base font-normal text-[#235e4f] hover:bg-[#e7efea] focus-visible:outline-2 focus-visible:outline-[#235e4f] xl:[@media(hover:hover)_and_(pointer:fine)]:group-[:not(:hover):not(:focus-within)]:opacity-0"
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

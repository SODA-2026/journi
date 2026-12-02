import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarDays, GripVertical, Luggage, MapPin, Plane, PlusCircle, X } from "lucide-react";
import { createTrip } from "../TripFetch.ts";
import { validate } from "../TripValidation.ts";
import type { TripFormData, TripFormErrors, TripResponse } from "../trips.ts";
import { DestinationSelect } from "../../destinations/DestinationSelect.tsx";
import { getCityCoordinates } from "../../destinations/cityCoordinates";
import { CityInfo } from "../../explore/components/CityInfo";
import coastalScenery from "../../../images/backgrounds/Gemini_Generated_Image_fvs7psfvs7psfvs7.jpg";

const TripMap = lazy(() => import("../../../shared/components/TripMap")
    .then(({ TripMap }) => ({ default: TripMap })));

const emptyForm: TripFormData = {
    title: "",
    startDate: "",
    endDate: "",
    countryId: 0,
    cityId: 0,
    destinations: [],
};

export function TripForm() {
    const [formData, setFormData] = useState<TripFormData>({ ...emptyForm });
    const [errors, setErrors] = useState<TripFormErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [createdTrip, setCreatedTrip] = useState<TripResponse | null>(null);
    const [exploredCity, setExploredCity] = useState<{ cityId: number; countryId: number; countryName: string; returnFocus?: HTMLButtonElement } | null>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const backToMap = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (exploredCity) backToMap.current?.focus();
    }, [exploredCity]);

    const [showErrors, setShowErrors] = useState(false);
    const [resetKey, setResetKey] = useState(0);
    const [selectedDestination, setSelectedDestination] = useState<{
        countryId: number;
        cityId: number;
        countryName: string;
        cityName: string;
    } | null>(null);
    const [destinations, setDestinations] = useState<
        Array<{ countryId: number; cityId: number; countryName: string; cityName: string }>
    >([]);

    // More security than disabled:submitting in
    // Prevents multiple requests while a request is in progress.
    const requestInProgress = useRef(false);

    const clearMessages = () => {
        setCreatedTrip(null);
        setSubmitError("");
    };

    // const [countryId, setCountryId] = useState(0);
    // const [cityId, setCityId] = useState(0);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;

        clearMessages();

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: undefined,
        }));
    };

    const handleCountryChange = (countryId: number) => {
        clearMessages();
        setSelectedDestination(null);

        setFormData((prev) => ({
            ...prev,
            countryId,
            cityId: 0,
        }));
    };

    const handleCityChange = (cityId: number) => {
        clearMessages();

        setFormData((prev) => ({
            ...prev,
            cityId,
        }));
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (requestInProgress.current) {
            return;
        }

        clearMessages();
        setShowErrors(true);

        const dataToSubmit: TripFormData = {
            ...formData,
            title: formData.title.trim(),
            destinations: destinations.map(({ cityId }) => ({ cityId })),
        };

        const newErrors = validate(dataToSubmit);
        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        requestInProgress.current = true;
        setSubmitting(true);

        try {
            const savedTrip = await createTrip(dataToSubmit);
            setCreatedTrip(savedTrip);
            setFormData({ ...emptyForm });
            setDestinations([]);
            setExploredCity(null);
            setSelectedDestination(null);
            setErrors({});
            setShowErrors(false);

            // Resets the internal state of DestinationSelect.
            setResetKey((prev) => prev + 1);
        } catch (err) {
            console.error("Failed to create trip:", err);
            setSubmitError("Kunde inte skapa resan. Försök igen.");
        } finally {
            requestInProgress.current = false;
            setSubmitting(false);
        }

        // console.log(formData);
    };

    const addDestination = () => {
        if (!selectedDestination || selectedDestination.cityId === 0) return;
        if (destinations.some((destination) => destination.cityId === selectedDestination.cityId)) return;
        setDestinations((prev) => [...prev, selectedDestination]);
        setSelectedDestination(null);
        setResetKey((prev) => prev + 1);
    };

    const removeDestination = (cityId: number) => {
        setDestinations((prev) => prev.filter((destination) => destination.cityId !== cityId));
    };

    const moveDestination = (index: number, direction: -1 | 1) => {
        const nextIndex = index + direction;
        if (nextIndex < 0 || nextIndex >= destinations.length) return;
        setDestinations((prev) => {
            const updated = [...prev];
            [updated[index], updated[nextIndex]] = [updated[nextIndex], updated[index]];
            return updated;
        });
    };

    const routeStops = useMemo(() => destinations.map(destination => ({
        id: destination.cityId,
        name: destination.cityName,
        coordinates: getCityCoordinates(destination.countryName, destination.cityName),
    })), [destinations]);

    const routeCountries = new Set(destinations.map(destination => destination.countryName));
    const routeDescription = destinations.length === 0
        ? "Lägg till destinationer och se din resrutt växa fram."
        : [
            destinations.length === 1 ? "1 destination" : `${destinations.length} destinationer`,
            routeCountries.size === 1 ? destinations[0].countryName : "",
        ].filter(Boolean).join(" · ");

    const inputClass = "h-12 w-full min-w-0 rounded-xl border border-[#c9b28a] bg-[#faf1dd] px-4 text-base text-[#3b2d1a] placeholder:text-[#8a7554] focus:outline-2 focus:outline-[#a9771f]";
    const iconButtonClass = "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6b4526] hover:bg-[#f0e2c4] focus-visible:outline-2 focus-visible:outline-[#a9771f] disabled:cursor-not-allowed disabled:opacity-30";

    return (
        <div className="w-full text-[#3b2d1a]">
            <header className="relative mb-5 overflow-hidden rounded-3xl py-3 sm:mb-6 lg:py-6">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 hidden w-3/4 bg-cover bg-center opacity-60 [mask-image:linear-gradient(to_right,transparent,black_65%)] lg:block"
                    style={{ backgroundImage: `url(${coastalScenery})` }}
                />
                <div className="relative z-10 max-w-3xl">
                    <h1 className="text-3xl font-bold tracking-tight">Skapa en resa</h1>
                    <p className="mt-3 text-[#77613f] sm:text-lg">
                        Vart går ditt nästa äventyr?
                    </p>
                </div>
                <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 hidden h-32 w-72 opacity-40 xl:block">
                    <svg viewBox="0 0 280 120" className="h-full w-full fill-none stroke-[#a98a5a]" strokeWidth="1.5">
                        <path d="M50 110 155 13 182 47 198 35 275 106 M91 77 155 13 148 47 169 62 180 81 M10 108 77 57 99 72 M118 110 188 63 228 105" />
                        <path d="M0 39 C25 5 45 38 68 27 S106 11 124 5" strokeDasharray="5 6" />
                    </svg>
                    <Plane size={22} className="absolute left-24 top-0 -rotate-12 text-[#6b4526]" />
                </div>
            </header>

            <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <form ref={formRef} onSubmit={handleSubmit} noValidate className="min-w-0 rounded-3xl border border-[#d8c49e] bg-[#faf1dd]/80 p-4 sm:p-5">
                    <fieldset disabled={submitting} className="min-w-0 divide-y divide-[#e6d4ae]">
                        <section className="grid gap-4 pb-4 sm:pb-5">
                            <div className="flex items-start gap-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f0e2c4] text-[#4a3020]" aria-hidden="true"><Luggage size={27} /></span>
                                <div>
                                    <label htmlFor="title" className="text-xl font-bold text-[#4a3020]">Titel</label>
                                    <p className="mt-1 text-sm text-[#77613f]">Ge din resa ett namn.</p>
                                </div>
                            </div>
                            <div className="min-w-0">
                                <input type="text" name="title" id="title" value={formData.title} onChange={handleChange}
                                    aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "title-error" : undefined}
                                    className={inputClass} placeholder="Till exempel En helg i Lund, Sverige" />
                                {errors.title && <p id="title-error" className="mt-2 text-sm text-[#8a2f1f]">{errors.title}</p>}
                            </div>
                        </section>

                        <section aria-labelledby="destinations-heading" className="grid gap-4 py-4 sm:py-5">
                            <div className="flex items-start gap-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f0e2c4] text-[#4a3020]" aria-hidden="true"><MapPin size={28} /></span>
                                <div>
                                    <h2 id="destinations-heading" className="text-xl font-bold text-[#4a3020]">Destinationer</h2>
                                    <p className="mt-1 max-w-xs text-sm text-[#77613f]">Välj land och stad och lägg till dina destinationer i rätt ordning.</p>
                                </div>
                            </div>
                            <div className="min-w-0">
                                <DestinationSelect key={resetKey} showErrors={showErrors}
                                    onCountryChange={handleCountryChange} onCityChange={handleCityChange} onSelectionChange={setSelectedDestination}
                                    onExploreCity={(city, countryName) => setExploredCity({ cityId: city.id, countryId: city.countryId, countryName })}>
                                    <button type="button" onClick={addDestination} disabled={!selectedDestination?.cityId}
                                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#a98a5a] bg-[#f5ecd6] px-4 py-2 font-semibold text-[#4a3020] hover:bg-[#e6d4ae] focus-visible:outline-2 focus-visible:outline-[#a9771f] disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2">
                                        <PlusCircle size={21} aria-hidden="true" /> Lägg till destination
                                    </button>
                                </DestinationSelect>
                                {destinations.length > 0 && <ol aria-label="Resplan" className="mt-4 flex flex-col gap-3">
                                    {destinations.map((destination, index) => (
                                        <li key={destination.cityId} onDragOver={event => { if (!submitting) event.preventDefault(); }}
                                            onDrop={event => {
                                                event.preventDefault();
                                                if (submitting) return;
                                                const cityId = Number(event.dataTransfer.getData("text/plain"));
                                                setDestinations(current => {
                                                    const from = current.findIndex(item => item.cityId === cityId);
                                                    const to = current.findIndex(item => item.cityId === destination.cityId);
                                                    if (from < 0 || to < 0 || from === to) return current;
                                                    const updated = [...current];
                                                    const [moved] = updated.splice(from, 1);
                                                    updated.splice(to, 0, moved);
                                                    return updated;
                                                });
                                            }}
                                            className="flex flex-wrap items-center gap-3 rounded-xl border border-[#d8c49e] bg-[#f7ecd6] px-3 py-3 sm:flex-nowrap sm:px-4">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0e2c4] font-semibold text-[#4a3020]">{index + 1}.</span>
                                            <span className="min-w-0 flex-1 break-words font-medium">
                                                <button
                                                    type="button"
                                                    className="rounded-sm text-left text-[#6b4526] underline underline-offset-2 hover:text-[#4a3020] focus-visible:outline-2 focus-visible:outline-offset-2"
                                                    onClick={event => setExploredCity({ ...destination, returnFocus: event.currentTarget })}
                                                >
                                                    {destination.cityName}
                                                </button>, {destination.countryName}
                                            </span>
                                            <div className="ml-auto flex items-center">
                                                <button type="button" className={iconButtonClass} disabled={index === 0}
                                                    onClick={() => moveDestination(index, -1)} aria-label={`Flytta ${destination.cityName} uppåt`}><ArrowUp size={18} aria-hidden="true" /></button>
                                                <button type="button" className={iconButtonClass} disabled={index === destinations.length - 1}
                                                    onClick={() => moveDestination(index, 1)} aria-label={`Flytta ${destination.cityName} nedåt`}><ArrowDown size={18} aria-hidden="true" /></button>
                                                <span draggable={!submitting} onDragStart={event => {
                                                    if (submitting) { event.preventDefault(); return; }
                                                    event.dataTransfer.setData("text/plain", String(destination.cityId));
                                                    event.dataTransfer.effectAllowed = "move";
                                                }} title="Dra för att ändra ordningen. Du kan också använda pilknapparna."
                                                    className="hidden cursor-grab p-2 text-[#77613f] active:cursor-grabbing sm:inline-flex" aria-hidden="true"><GripVertical size={20} /></span>
                                                <button type="button" className={`${iconButtonClass} hover:text-[#8a2f1f]`}
                                                    onClick={() => removeDestination(destination.cityId)} aria-label={`Ta bort ${destination.cityName}`}><X size={21} aria-hidden="true" /></button>
                                            </div>
                                        </li>
                                    ))}
                                </ol>}
                            </div>
                        </section>

                        <section aria-labelledby="dates-heading" className="grid gap-4 py-4 sm:py-5">
                            <div className="flex items-start gap-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f0e2c4] text-[#4a3020]" aria-hidden="true"><CalendarDays size={27} /></span>
                                <div>
                                    <h2 id="dates-heading" className="text-xl font-bold text-[#4a3020]">Resedatum</h2>
                                    <p className="mt-1 text-sm text-[#77613f]">När planerar du att resa?</p>
                                </div>
                            </div>
                            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                                <div className="flex min-w-0 flex-col gap-2">
                                    <label htmlFor="startDate" className="text-sm font-medium text-[#77613f]">Startdatum</label>
                                    <input type="date" name="startDate" id="startDate" value={formData.startDate} onChange={handleChange}
                                        aria-invalid={Boolean(errors.startDate)} aria-describedby={errors.startDate ? "startDate-error" : undefined} className={inputClass} />
                                    {errors.startDate && <p id="startDate-error" className="text-sm text-[#8a2f1f]">{errors.startDate}</p>}
                                </div>
                                <div className="flex min-w-0 flex-col gap-2">
                                    <label htmlFor="endDate" className="text-sm font-medium text-[#77613f]">Slutdatum</label>
                                    <input type="date" name="endDate" id="endDate" value={formData.endDate} onChange={handleChange}
                                        aria-invalid={Boolean(errors.endDate)} aria-describedby={errors.endDate ? "endDate-error" : undefined} className={inputClass} />
                                    {errors.endDate && <p id="endDate-error" className="text-sm text-[#8a2f1f]">{errors.endDate}</p>}
                                </div>
                            </div>
                        </section>

                        <div className="pt-4 sm:pt-5">
                            <button className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#4a3020] px-6 py-3 text-lg font-semibold text-white hover:bg-[#3a2618] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a9771f] disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={submitting}>
                                {submitting ? "Skapar…" : "Skapa resa"} <ArrowRight size={23} aria-hidden="true" />
                            </button>
                        </div>
                    </fieldset>
                    {submitError && <p role="alert" className="mt-4 rounded-lg border border-[#d9a892] bg-[#f7e3da] px-4 py-3 text-[#8a2f1f]">{submitError}</p>}
                    {createdTrip && (
                        <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d8c49e] bg-[#f5ecd6] px-4 py-3 text-[#6b4526]">
                            <p>Resan &quot;{createdTrip.title}&quot; har skapats.</p>
                            <Link to={`/trips/${createdTrip.id}`} className="inline-flex items-center gap-2 rounded font-medium underline underline-offset-4 hover:text-[#4a3020] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a9771f]">
                                Öppna resan <ArrowRight size={17} aria-hidden="true" />
                            </Link>
                        </div>
                    )}
                </form>
                {exploredCity ? (
                    <section aria-label="Utforska resmål"
                        className="flex min-w-0 flex-col items-start rounded-3xl border border-[#d8c49e] bg-[#faf1dd]/80 p-4 sm:p-5 lg:[contain:size]">
                        <button
                            ref={backToMap}
                            type="button"
                            onClick={() => {
                                setExploredCity(null);
                                const previousTrigger = exploredCity.returnFocus;
                                if (previousTrigger?.isConnected) {
                                    previousTrigger.focus();
                                } else {
                                    formRef.current?.querySelector<HTMLButtonElement>("#city")?.focus();
                                }
                            }}
                            className="mb-4 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 font-semibold text-[#6b4526] hover:bg-[#f0e2c4]"
                        >
                            <ArrowLeft size={18} aria-hidden="true" /> Tillbaka till kartan
                        </button>
                        <div key={exploredCity.cityId} tabIndex={0} role="region" aria-label="Stadsinformation"
                            className="min-h-0 w-full rounded-sm focus-visible:outline-2 focus-visible:outline-[#a9771f] max-h-[min(28rem,50dvh)] overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable] pr-2 lg:max-h-none lg:flex-1">
                            <CityInfo
                                cityId={exploredCity.cityId}
                                countryNames={{ [exploredCity.countryId]: exploredCity.countryName }}
                                embedded
                            />
                        </div>
                    </section>
                ) : (
                    <div className="min-w-0 flex flex-col">
                        <Suspense fallback={<p className="p-5 text-[#77613f]">Laddar karta…</p>}>
                            <TripMap stops={routeStops} description={routeDescription} />
                        </Suspense>
                    </div>
                )}
            </div>
        </div>
    );
}

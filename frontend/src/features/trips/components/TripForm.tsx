import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, MapPin, Plane, PlusCircle } from "lucide-react";
import { createTrip } from "../TripFetch.ts";
import { validate } from "../TripValidation.ts";
import type { TripFormData, TripFormErrors, TripResponse } from "../trips.ts";
import { DestinationSelect } from "../../destinations/DestinationSelect.tsx";
import { getCityCoordinates } from "../../destinations/cityCoordinates";
import { CompassArrow, RemoveRouteIcon } from "./RouteIcons";
import { TripCityPreview } from "./TripCityPreview";
import { TripCreatedDialog } from "./TripCreatedDialog";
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

    const inputClass = "h-10 w-full min-w-0 rounded-lg border border-[#9fb0aa] bg-white px-4 text-base text-[#1d4237] placeholder:text-[#7b857f] focus:outline-2 focus:outline-[#235e4f]";
    const iconButtonClass = "rounded-full p-1.5 transition-colors hover:bg-[#e5eedc] disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-transparent";

    return (
        <div className="w-full font-corm text-[#1d4237]">
            <header className="relative mb-5 overflow-hidden rounded-2xl py-3 sm:mb-6 lg:py-6">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 hidden w-3/4 bg-cover bg-center opacity-60 [mask-image:linear-gradient(to_right,transparent,black_65%)] lg:block"
                    style={{ backgroundImage: `url(${coastalScenery})` }}
                />
                <div className="relative z-10 max-w-3xl font-play">
                    <h1 className="text-3xl font-bold tracking-tight">Skapa en resa</h1>
                    <p className="mt-3 text-[#526c62] sm:text-lg">
                        Vart går ditt nästa äventyr?
                    </p>
                </div>
                <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 hidden h-32 w-72 opacity-40 xl:block">
                    <svg viewBox="0 0 280 120" className="h-full w-full fill-none stroke-[#77a383]" strokeWidth="1.5">
                        <path d="M50 110 155 13 182 47 198 35 275 106 M91 77 155 13 148 47 169 62 180 81 M10 108 77 57 99 72 M118 110 188 63 228 105" />
                        <path d="M0 39 C25 5 45 38 68 27 S106 11 124 5" strokeDasharray="5 6" />
                    </svg>
                    <Plane size={22} className="absolute left-24 top-0 -rotate-12 text-[#235e4f]" />
                </div>
            </header>

            <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="min-w-0 lg:col-span-2">
                    <fieldset disabled={submitting} className="grid min-w-0 items-start gap-3 rounded-t-2xl bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                        <div className="flex min-w-0 flex-col gap-2 sm:col-span-2 lg:col-span-1">
                            <label htmlFor="title" className="text-sm font-medium text-[#526c62]">Resans namn</label>
                            <input type="text" name="title" id="title" value={formData.title} onChange={handleChange}
                                aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "title-error" : undefined}
                                className={inputClass} placeholder="Till exempel En helg i Lund, Sverige" />
                            {errors.title && <p id="title-error" className="text-sm text-red-700">{errors.title}</p>}
                        </div>
                        <div className="flex min-w-0 flex-col gap-2">
                            <label htmlFor="startDate" className="text-sm font-medium text-[#526c62]">Startdatum</label>
                            <input type="date" name="startDate" id="startDate" value={formData.startDate} onChange={handleChange}
                                aria-invalid={Boolean(errors.startDate)} aria-describedby={errors.startDate ? "startDate-error" : undefined} className={inputClass} />
                            {errors.startDate && <p id="startDate-error" className="text-sm text-red-700">{errors.startDate}</p>}
                        </div>
                        <div className="flex min-w-0 flex-col gap-2">
                            <label htmlFor="endDate" className="text-sm font-medium text-[#526c62]">Slutdatum</label>
                            <input type="date" name="endDate" id="endDate" value={formData.endDate} onChange={handleChange}
                                aria-invalid={Boolean(errors.endDate)} aria-describedby={errors.endDate ? "endDate-error" : undefined} className={inputClass} />
                            {errors.endDate && <p id="endDate-error" className="text-sm text-red-700">{errors.endDate}</p>}
                        </div>
                    </fieldset>
                    <div className="min-w-0 w-full overflow-x-auto min-h-11 rounded-b-2xl bg-[#e8f0dd]">
                        {routeStops.length > 0 && (
                            <ol aria-label="Resruttens stopp" className="flex w-max min-w-full items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-[#134c38] sm:gap-5">
                                {routeStops.map((stop, index) => (
                                    <li key={stop.id} className="flex items-center gap-2 whitespace-nowrap">
                                        {index > 0 && <ArrowRight size={17} className="mr-1" aria-hidden="true" />}
                                        <MapPin size={17} aria-hidden="true" />
                                        {stop.name}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </div>
                </div>

                <div className="flex min-w-0 flex-col rounded-2xl border border-[#e1e5de] bg-white/70 p-4 sm:p-5">
                    <fieldset disabled={submitting} className="min-w-0">
                        <section aria-labelledby="destinations-heading" className="grid gap-4 pb-4 sm:pb-5">
                            <div className="flex items-start gap-4">
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e8f0dd] text-[#134c38]" aria-hidden="true"><MapPin size={28} /></span>
                                <div>
                                    <h2 id="destinations-heading" className="text-xl font-bold text-[#134c38]">Destinationer</h2>
                                    <p className="mt-1 max-w-xs text-sm text-[#526c62]">Välj land och stad och lägg till dina destinationer i rätt ordning.</p>
                                </div>
                            </div>
                            <div className="min-w-0">
                                <DestinationSelect key={resetKey} showErrors={showErrors}
                                    onCountryChange={handleCountryChange} onCityChange={handleCityChange} onSelectionChange={setSelectedDestination}
                                    onExploreCity={(city, countryName) => setExploredCity({ cityId: city.id, countryId: city.countryId, countryName })}>
                                    <button type="button" onClick={addDestination} disabled={!selectedDestination?.cityId}
                                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#235e4f] px-4 text-base font-normal text-[#235e4f] transition hover:bg-[#235e4f]/10 focus-visible:outline-2 focus-visible:outline-[#235e4f] disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2">
                                        <PlusCircle size={21} aria-hidden="true" /> Lägg till destination
                                    </button>
                                </DestinationSelect>
                                {destinations.length > 0 && <ol aria-label="Resplan" className="mt-4 flex flex-col gap-3">
                                    {destinations.map((destination, index) => (
                                        <li key={destination.cityId}
                                            className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-[#9fb0aa] bg-white py-0.5 pl-3 pr-2 sm:flex-nowrap">
                                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e7efea] text-sm font-semibold text-[#1d4237]">{index + 1}.</span>
                                            <span className="min-w-0 flex-1 break-words font-medium">
                                                <button
                                                    type="button"
                                                    className="rounded-sm text-left text-[#235e4f] underline underline-offset-2 hover:text-[#134c38] focus-visible:outline-2 focus-visible:outline-offset-2"
                                                    onClick={event => setExploredCity({ ...destination, returnFocus: event.currentTarget })}
                                                >
                                                    {destination.cityName}
                                                </button>, {destination.countryName}
                                            </span>
                                            <div className="ml-auto flex shrink-0 items-center gap-1">
                                                <button type="button" className={iconButtonClass} disabled={index === 0}
                                                    onClick={() => moveDestination(index, -1)} aria-label="Flytta upp"><CompassArrow direction="up" /></button>
                                                <button type="button" className={iconButtonClass} disabled={index === destinations.length - 1}
                                                    onClick={() => moveDestination(index, 1)} aria-label="Flytta ner"><CompassArrow direction="down" /></button>
                                                <button type="button" className="rounded-full p-1.5 text-[#ab8060] transition-colors hover:bg-[#f4eae3] hover:text-[#b44b40]"
                                                    onClick={() => removeDestination(destination.cityId)} aria-label="Ta bort"><RemoveRouteIcon /></button>
                                            </div>
                                        </li>
                                    ))}
                                </ol>}
                            </div>
                        </section>
                    </fieldset>
                    {submitError && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">{submitError}</p>}
                    <div className="mt-auto border-t border-[#9fb0aa]/40 pt-4 sm:pt-5">
                        <button className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#235e4f] bg-[#235e4f] px-4 text-base font-normal text-white hover:bg-[#1d4237] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#235e4f] disabled:cursor-not-allowed disabled:opacity-40" type="submit" disabled={submitting}>
                            {submitting ? "Skapar…" : "Skapa resa"} <ArrowRight size={21} aria-hidden="true" />
                        </button>
                    </div>
                </div>
                {exploredCity ? (
                    <section aria-label="Utforska resmål"
                        className={`flex min-w-0 flex-col items-start rounded-2xl border border-[#e1e5de] bg-white/70 p-4 [contain:size] sm:p-5 ${routeStops.length === 0 ? "min-h-[318px] sm:min-h-[390px] lg:min-h-[470px]" : "min-h-[350px] sm:min-h-[454px] lg:min-h-[600px]"}`}>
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
                            className="mb-4 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 font-semibold text-[#235e4f] hover:bg-[#e8f0dd]"
                        >
                            <ArrowLeft size={18} aria-hidden="true" /> Tillbaka till kartan
                        </button>
                        <div key={exploredCity.cityId} tabIndex={0} role="region" aria-label="Stadsinformation"
                            className="min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto rounded-sm pr-2 [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-[#235e4f]">
                            <TripCityPreview
                                cityId={exploredCity.cityId}
                                countryName={exploredCity.countryName}
                            />
                        </div>
                    </section>
                ) : (
                    <div className="min-w-0 flex flex-col">
                        <Suspense fallback={<p className="p-5 text-[#526c62]">Laddar karta…</p>}>
                            <TripMap stops={routeStops} description={routeDescription} />
                        </Suspense>
                    </div>
                )}
            </form>
            {createdTrip && <TripCreatedDialog trip={createdTrip} onClose={() => setCreatedTrip(null)} />}
        </div>
    );
}

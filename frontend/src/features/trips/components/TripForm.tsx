import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { MapPin, PlusCircle } from "lucide-react";
import { createTrip } from "../TripFetch.ts";
import { validate } from "../TripValidation.ts";
import type { TripFormData, TripFormErrors, TripResponse } from "../trips.ts";
import { DestinationSelect } from "../../destinations/DestinationSelect.tsx";
import { getCityCoordinates } from "../../destinations/cityCoordinates";
import { PageHeader } from "../../../shared/PageHeader";
import { TripDestinationList, type TripFormDestination } from "./TripDestinationList";
import { CompassArrow } from "./RouteIcons";
import { TripCityPreview } from "./TripCityPreview";
import { TripCreatedDialog } from "./TripCreatedDialog";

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
    const [selectedDestination, setSelectedDestination] = useState<TripFormDestination | null>(null);
    const [destinations, setDestinations] = useState<TripFormDestination[]>([]);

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

    const routePanelHeight = routeStops.length === 0
        ? "min-h-[318px] sm:min-h-[390px] lg:min-h-[470px]"
        : "min-h-[350px] sm:min-h-[454px] lg:min-h-[600px]";

    const inputClass = "h-12 w-full min-w-0 rounded-xl border border-[#c9b28a] bg-[#faf1dd] px-4 text-base text-[#3b2d1a] placeholder:text-[#8a7554] focus:outline-2 focus:outline-[#a9771f]";

    return (
        <div className="w-full font-corm text-[#3b2d1a]">
            <PageHeader
                title="Skapa en resa"
                description="Vart går ditt nästa äventyr?"
                className="font-play"
            />

            <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="min-w-0 lg:col-span-2">
                    <fieldset disabled={submitting} className="grid min-w-0 items-start gap-3 rounded-t-2xl border border-[#d8c49e] border-b-0 bg-[#faf1dd]/80 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                        <div className="flex min-w-0 flex-col gap-2 sm:col-span-2 lg:col-span-1">
                            <label htmlFor="title" className="text-sm font-medium text-[#77613f]">Resans namn</label>
                            <input type="text" name="title" id="title" value={formData.title} onChange={handleChange}
                                aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? "title-error" : undefined}
                                className={inputClass} placeholder="Till exempel En helg i Lund, Sverige" />
                            {errors.title && <p id="title-error" className="text-sm text-[#8a2f1f]">{errors.title}</p>}
                        </div>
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
                    </fieldset>
                    <div className="min-w-0 w-full overflow-x-auto min-h-11 rounded-b-2xl bg-[#f0e2c4]">
                        {routeStops.length > 0 && (
                            <ol aria-label="Resruttens stopp" className="flex w-max min-w-full items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-[#4a3020] sm:gap-5">
                                {routeStops.map((stop, index) => (
                                    <li key={stop.id} className="flex items-center gap-2 whitespace-nowrap">
                                        {index > 0 && <CompassArrow direction="right" className="mr-1 size-5 shrink-0" />}
                                        <MapPin size={17} aria-hidden="true" />
                                        {stop.name}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </div>
                </div>

                <div className="flex min-w-0 flex-col rounded-2xl border border-[#d8c49e] bg-[#faf1dd]/80 p-4 sm:p-5">
                    <fieldset disabled={submitting} className="min-w-0">
                        <section aria-labelledby="destinations-heading" className="grid gap-4 pb-4 sm:pb-5">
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
                                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#a98a5a] bg-[#f5ecd6] px-4 py-2 font-semibold text-[#4a3020] transition hover:bg-[#e6d4ae] focus-visible:outline-2 focus-visible:outline-[#a9771f] disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2">
                                        <PlusCircle size={21} aria-hidden="true" /> Lägg till destination
                                    </button>
                                </DestinationSelect>
                                <TripDestinationList
                                    destinations={destinations}
                                    onMove={moveDestination}
                                    onRemove={removeDestination}
                                    onExplore={(destination, returnFocus) => setExploredCity({ ...destination, returnFocus })}
                                />
                            </div>
                        </section>
                    </fieldset>
                    {submitError && <p role="alert" className="mb-4 rounded-lg border border-[#d9a892] bg-[#f7e3da] px-4 py-3 text-[#8a2f1f]">{submitError}</p>}
                    <div className="mt-auto border-t border-[#d8c49e] pt-4 sm:pt-5">
                        <button className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4a3020] px-4 text-base font-semibold text-white hover:bg-[#3a2618] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a9771f] disabled:cursor-not-allowed disabled:opacity-40" type="submit" disabled={submitting}>
                            {submitting ? "Skapar…" : "Skapa resa"} <CompassArrow direction="right" tone="light" />
                        </button>
                    </div>
                </div>
                <div className={`relative min-w-0 ${routePanelHeight}`}>
                    <div className="absolute inset-0 flex flex-col">
                        {exploredCity ? (
                            <section aria-label="Utforska resmål"
                                className="flex min-h-0 flex-1 flex-col items-start rounded-2xl border border-[#d8c49e] bg-[#faf1dd]/80 p-4 sm:p-5">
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
                                    <CompassArrow direction="left" /> Tillbaka till kartan
                                </button>
                                <div key={exploredCity.cityId} tabIndex={0} role="region" aria-label="Stadsinformation"
                                    className="min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto rounded-sm pr-2 [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-[#a9771f]">
                                    <TripCityPreview
                                        cityId={exploredCity.cityId}
                                        countryName={exploredCity.countryName}
                                    />
                                </div>
                            </section>
                        ) : (
                            <Suspense fallback={<p className="p-5 text-[#77613f]">Laddar karta…</p>}>
                                <TripMap stops={routeStops} description={routeDescription} />
                            </Suspense>
                        )}
                    </div>
                </div>
            </form>
            {createdTrip && <TripCreatedDialog trip={createdTrip} onClose={() => setCreatedTrip(null)} />}
        </div>
    );
}

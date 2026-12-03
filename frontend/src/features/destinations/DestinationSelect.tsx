import { DestinationDropdown } from "./DestinationDropdown";
import { useEffect, useState, type ReactNode } from "react";

import type { City, Country } from "./destination";
import { getCities, getCountries } from "./DestinationApi";

type DestinationSelectProps = {
    showErrors: boolean;
    children?: ReactNode;
    onCountryChange: (countryId: number) => void;
    onCityChange: (cityId: number) => void;
    onExploreCity: (city: City, countryName: string) => void;
    onSelectionChange?: (selection: { countryId: number; cityId: number; countryName: string; cityName: string }) => void;
};

export function DestinationSelect({
    showErrors,
    children,
    onCountryChange,
    onCityChange,
    onExploreCity,
    onSelectionChange,
}: DestinationSelectProps) {
    const [cities, setCities] = useState<City[]>([]);
    const [countries, setCountries] = useState<Country[]>([]);
    const [countryId, setCountryId] = useState(0);
    const [cityId, setCityId] = useState(0);
    const [loadingCountries, setLoadingCountries] = useState(true);
    const [loadingCities, setLoadingCities] = useState(false);
    const countryError = countryId === 0 ? "Du måste välja ett land" : "";
    const cityError = cityId === 0 ? "Du måste välja en stad" : "";

    useEffect(() => {
        if (countryId === 0) return;
        let active = true;
        getCities(countryId)
            .then((data) => { if (active) setCities(data); })
            .catch((error) => console.error(error))
            .finally(() => { if (active) setLoadingCities(false); });
        return () => { active = false; };
    }, [countryId]);

    useEffect(() => {
        getCountries()
            .then((data) => setCountries(data))
            .catch((error) => console.error(error))
            .finally(() => setLoadingCountries(false));
    }, []);

    function handleCitySelect(newCityId: number) {
        setCityId(newCityId);
        onCityChange(newCityId);
        if (onSelectionChange) {
            const country = countries.find((c) => c.countryId === countryId);
            const city = cities.find((c) => c.id === newCityId);
            onSelectionChange({
                countryId,
                cityId: newCityId,
                countryName: country?.name ?? "",
                cityName: city?.name ?? "",
            });
        }
    }
    function handleCountrySelect(newCountryId: number) {
        if (newCountryId === countryId) return;
        setCities([]);
        setLoadingCities(newCountryId !== 0);
        setCountryId(newCountryId);
        onCountryChange(newCountryId);
        onCityChange(0);
        setCityId(0);
    }
    return (
        <div className="grid w-full min-w-0 grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="country" className="text-sm font-medium text-[#77613f]">
                    Land
                </label>
                <DestinationDropdown
                    id="country" placeholder="Välj land"
                    options={countries.map(country => ({ id: country.countryId, name: country.name }))}
                    value={countryId} onChange={handleCountrySelect}
                    loading={loadingCountries} loadingText="Laddar länder…" emptyText="Inga länder att visa."
                />
                {showErrors && countryError && (
                    <p className="text-sm text-[#8a2f1f]">{countryError}</p>
                )}
            </div>

            <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="city" className="text-sm font-medium text-[#77613f]">
                    Stad
                </label>
                <DestinationDropdown
                    id="city" placeholder="Välj stad"
                    options={cities.filter(city => city.countryId === countryId)} value={cityId}
                    loadingText="Laddar städer…" emptyText="Inga städer att visa."
                    onChange={handleCitySelect} disabled={countryId === 0} loading={loadingCities}
                    onExplore={city => {
                        handleCitySelect(city.id);
                        onExploreCity(city, countries.find(country => country.countryId === city.countryId)?.name ?? "");
                    }}
                />
                {countryId === 0 ? (
                    <p className="text-sm text-[#77613f]">Välj land först</p>
                ) : (
                    showErrors &&
                    cityError && (
                        <p className="text-sm text-[#8a2f1f]">{cityError}</p>
                    )
                )}
            </div>
            {children}
        </div>
    );
}

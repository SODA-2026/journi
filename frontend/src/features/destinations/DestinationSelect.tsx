import { CitySelect } from "./CitySelect";
import { useEffect, useState, type ReactNode } from "react";

import type { City, Country } from "./destination";
import { getCities, getCountries } from "./DestinationApi";

type DestinationSelectProps = {
    showErrors: boolean;
    children?: ReactNode;
    onCountryChange: (countryId: number) => void;
    onCityChange: (cityId: number) => void;
    onSelectionChange?: (selection: { countryId: number; cityId: number; countryName: string; cityName: string }) => void;
};

export function DestinationSelect({
    showErrors,
    children,
    onCountryChange,
    onCityChange,
    onSelectionChange,
}: DestinationSelectProps) {
    const [cities, setCities] = useState<City[]>([]);
    const [countries, setCountries] = useState<Country[]>([]);
    const [countryId, setCountryId] = useState(0);
    const [cityId, setCityId] = useState(0);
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
            .catch((error) => console.error(error));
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
    function handleCountrySelect(e: React.ChangeEvent<HTMLSelectElement>) {
        const newCountryId = Number(e.target.value);
        setCities([]);
        setLoadingCities(newCountryId !== 0);
        setCountryId(newCountryId);
        onCountryChange(newCountryId);
        onCityChange(0);
        setCityId(0);
    }
    return (
        <div className="grid w-full min-w-0 grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="country" className="text-sm font-medium text-[#526c62]">
                    Land
                </label>
                <select
                    id="country"
                    value={countryId}
                    onChange={handleCountrySelect}
                    className="h-12 w-full min-w-0 rounded-xl border border-[#d6ddd5] bg-white px-3 text-base text-[#1d4237] focus:outline-2 focus:outline-[#235e4f]"
                >
                    <option value={0}>Välj land</option>
                    {countries.map((c) => (
                        <option key={c.countryId} value={c.countryId}>
                            {c.name}
                        </option>
                    ))}
                </select>
                {showErrors && countryError && (
                    <p className="text-sm text-red-700">{countryError}</p>
                )}
            </div>

            <div className="flex min-w-0 flex-col gap-2">
                <label htmlFor="city" className="text-sm font-medium text-[#526c62]">
                    Stad
                </label>
                <CitySelect cities={cities.filter(city => city.countryId === countryId)} value={cityId}
                    onChange={handleCitySelect} disabled={countryId === 0} loading={loadingCities} />
                {countryId === 0 ? (
                    <p className="text-sm text-gray-500">Välj land först</p>
                ) : (
                    showErrors &&
                    cityError && (
                        <p className="text-sm text-red-700">{cityError}</p>
                    )
                )}
            </div>
            {children}
        </div>
    );
}

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { CityInfo } from "../features/explore/components/CityInfo";
import { getCountries } from "../features/destinations/DestinationApi";

export function CityPage() {
    const { id } = useParams();
    const cityId = Number(id);
    const [countryNames, setCountryNames] = useState<Record<number, string>>(
        {}
    );

    useEffect(() => {
        getCountries()
            .then((data) =>
                setCountryNames(
                    Object.fromEntries(data.map((c) => [c.countryId, c.name]))
                )
            )
            .catch((err) => console.error(err));
    }, []);

    return (
        <>
            <Link
                to="/explore"
                className="mb-4 inline-flex items-center gap-2 font-semibold text-[#5a3b26] underline underline-offset-4 hover:text-[#7a5614]"
            >
                Tillbaka
            </Link>
            <CityInfo key={cityId} cityId={cityId} countryNames={countryNames} />
        </>
    );
}

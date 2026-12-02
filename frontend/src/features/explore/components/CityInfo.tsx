import { useEffect, useState } from "react";
import { getCityById } from "../ExploreApi";
import type { City } from "../../destinations/destination";
import { cityExtras } from "../../destinations/cityExtras";
import { cityCover } from "../cityCovers";

type CityInfoProps = {
    cityId: number;
    countryNames: Record<number, string>;
    embedded?: boolean;
};

export function CityInfo({ cityId, countryNames, embedded = false }: CityInfoProps) {
    const [city, setCity] = useState<City>();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        getCityById(cityId)
            .then((data) => {
                if (!cancelled) setCity(data);
            })
            .catch((err) => {
                console.error(err);
                if (!cancelled) setError("Kunde inte hämta staden");
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [cityId]);

    if (isLoading) {
        return <p className="text-lg text-[#3b2d1a]/70">Laddar städer...</p>;
    }

    if (error) {
        return (
            <div className="rounded-xl border border-[#d9a892] bg-[#f7e3da] px-6 py-5">
                <p className="text-[#8a2f1f]">{error}</p>
            </div>
        );
    }

    if (!city) {
        return (
            <div className="rounded-xl border border-[#d9a892] bg-[#f7e3da] px-6 py-5">
                <p className="text-[#8a2f1f]">staden hittades inte</p>
            </div>
        );
    }
    const countryName = countryNames[city.countryId];
    const cityExtra = cityExtras[city.name];
    const seasons = cityExtra?.bestSeasons ?? [];
    const images = cityExtra?.images ?? [];
    const Heading = embedded ? "h2" : "h1";
    const SectionHeading = embedded ? "h3" : "h2";
    return (
        <div
            className={
                embedded
                    ? "space-y-4"
                    : "paper-panel-strong space-y-5 rounded-2xl p-6 sm:p-8"
            }
        >
            <header>
                <Heading className={`font-bold text-[#4a3020] ${embedded ? "text-xl" : "text-3xl"}`}>{city.name}</Heading>
                {countryName && <p className="text-sm text-[#77613f]">{countryName}</p>}
            </header>
            {city.shortDescription && <p>{city.shortDescription}</p>}

            <section>
                <SectionHeading className="font-semibold">Bästa restid</SectionHeading>
                {seasons.length > 0 ? (
                    <ul>
                        {seasons.map((season) => (
                            <li key={season}>{season}</li>
                        ))}
                    </ul>
                ) : (
                    <p>Ingen information än</p>
                )}
            </section>

            <section>
                <SectionHeading className="mb-2 font-semibold">Bilder</SectionHeading>
                {images.length > 0 ? (
                    <ul>
                        {images.map((image) => (
                            <li key={image.url}>
                                <img
                                    src={image.url}
                                    alt={`Bild på ${city.name}`}
                                    className="max-h-80 w-full rounded-xl object-cover"
                                />
                                <p>
                                    Foto: {image.author},{" "}
                                    <a
                                        href={image.licenseUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {image.license}
                                    </a>
                                </p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <img src={cityCover(city, countryName)} alt={city.name}
                        className="max-h-80 w-full rounded-xl object-cover" />
                )}
            </section>
        </div>
    );
}

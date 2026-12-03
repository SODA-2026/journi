import { useEffect, useState } from "react";
import { getCityById } from "../ExploreApi";
import type { City } from "../../destinations/destination";
import { cityExtras } from "../../destinations/cityExtras";
import { cityCover, cityGradient } from "../cityCovers";

type CityInfoProps = {
    cityId: number;
    countryNames: Record<number, string>;
    embedded?: boolean;
};

export function CityInfo({
    cityId,
    countryNames,
    embedded = false,
}: CityInfoProps) {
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
                    : "flex flex-col gap-6"
            }
        >
            <header className="overflow-hidden rounded-2xl border-b-2 border-b-[#d2a548]/50 paper-panel shadow-sm">
                <div className="relative">
                    <img
                        src={cityGradient(city.name)}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#3a2618]/90 via-[#3a2618]/55 to-[#3a2618]/25" />

                    <div className="relative px-5 py-10 sm:px-8 sm:py-14">
                        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-white/70">
                            Resmål
                        </p>
                        <Heading className="text-3xl font-bold tracking-tight text-white drop-shadow-sm sm:text-4xl">
                            {city.name}
                        </Heading>
                        {countryName && (
                            <p className="mt-2 text-white/85">{countryName}</p>
                        )}
                    </div>
                </div>
            </header>

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
                {city.shortDescription && (
                    <section className="rounded-2xl border border-[#d6e1d9] bg-white p-5 shadow-sm sm:p-6">
                        <SectionHeading className="mb-3 text-xl font-bold text-[#1d4237]">
                            Om {city.name}
                        </SectionHeading>
                        <p className="text-[#526c62]">
                            {city.shortDescription}
                        </p>
                    </section>
                )}

                <section className="rounded-2xl border border-[#d6e1d9] bg-white p-5 shadow-sm sm:p-6">
                    <SectionHeading className="mb-3 text-xl font-bold text-[#1d4237]">
                        Bästa restid
                    </SectionHeading>
                    {seasons.length > 0 ? (
                        <ul className="flex flex-wrap gap-2">
                            {seasons.map((season) => (
                                <li
                                    key={season}
                                    className="inline-flex items-center rounded-full bg-[#e7efea] px-3 py-1 text-sm font-medium text-[#1d4237]"
                                >
                                    {season}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-[#526c62]">
                            Ingen information än
                        </p>
                    )}
                </section>
            </div>

            <section className="rounded-2xl border border-[#d6e1d9] bg-white p-5 shadow-sm sm:p-6">
                <SectionHeading className="mb-4 text-xl font-bold text-[#1d4237]">
                    Bilder
                </SectionHeading>
                {images.length > 0 ? (
                    <ul className="grid gap-4 sm:grid-cols-2">
                        {images.map((image) => (
                            <li key={image.url}>
                                <figure className="flex flex-col gap-2">
                                    <img
                                        src={image.url}
                                        alt={`Bild på ${city.name}`}
                                        loading="lazy"
                                        className="h-56 w-full rounded-lg object-cover"
                                    />
                                    <figcaption className="text-xs text-[#526c62]">
                                        Foto: {image.author},{" "}
                                        <a
                                            href={image.licenseUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-medium text-[#235e4f] hover:text-[#1d4237] hover:underline"
                                        >
                                            {image.license}
                                        </a>
                                    </figcaption>
                                </figure>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <img
                        src={cityCover(city, countryName)}
                        alt={city.name}
                        className="h-56 w-full rounded-lg object-cover"
                    />
                )}
            </section>
        </div>
    );
}

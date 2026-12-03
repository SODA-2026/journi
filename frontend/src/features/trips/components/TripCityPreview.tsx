import { useCity } from "../../explore/useCity";
import { cityExtras } from "../../destinations/cityExtras";
import { cityCover } from "../../explore/cityCovers";

type TripCityPreviewProps = {
    cityId: number;
    countryName: string;
};

export function TripCityPreview({ cityId, countryName }: TripCityPreviewProps) {
    const { city, isLoading, error } = useCity(cityId);

    if (isLoading) {
        return <p className="text-lg text-[#1d4237]/70">Laddar städer...</p>;
    }

    if (error) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-5">
                <p className="text-red-700">{error}</p>
            </div>
        );
    }

    if (!city) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-5">
                <p className="text-red-700">staden hittades inte</p>
            </div>
        );
    }
    const cityExtra = cityExtras[city.name];
    const seasons = cityExtra?.bestSeasons ?? [];
    const images = cityExtra?.images ?? [];
    return (
        <div className="space-y-4">
            <header>
                <h2 className="text-xl font-bold text-[#134c38]">{city.name}</h2>
                {countryName && <p className="text-sm text-[#526c62]">{countryName}</p>}
            </header>
            {city.shortDescription && <p>{city.shortDescription}</p>}

            <section>
                <h3 className="font-semibold">Bästa restid</h3>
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
                <h3 className="mb-2 font-semibold">Bilder</h3>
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

import { useEffect, useState } from "react";
import { getCityById } from "./ExploreApi";
import type { City } from "../destinations/destination";

export function useCity(cityId: number) {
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

    return { city, isLoading, error };
}

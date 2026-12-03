import { Plane } from "lucide-react";
import coastalScenery from "../../images/backgrounds/Gemini_Generated_Image_fvs7psfvs7psfvs7.jpg";

export function TravelHeaderArtwork() {
    return (
        <>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 block w-3/4 bg-cover bg-center opacity-30 [mask-image:linear-gradient(to_right,transparent,black_65%)] lg:opacity-60"
                style={{ backgroundImage: `url(${coastalScenery})` }}
            />
            <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 hidden h-32 w-72 max-w-full opacity-40 xl:block">
                <svg viewBox="0 0 280 120" className="h-full w-full fill-none stroke-[#77a383]" strokeWidth="1.5">
                    <path d="M50 110 155 13 182 47 198 35 275 106 M91 77 155 13 148 47 169 62 180 81 M10 108 77 57 99 72 M118 110 188 63 228 105" />
                    <path d="M0 39 C25 5 45 38 68 27 S106 11 124 5" strokeDasharray="5 6" />
                </svg>
                <Plane size={22} className="absolute left-24 top-0 -rotate-12 text-[#235e4f]" />
            </div>
        </>
    );
}

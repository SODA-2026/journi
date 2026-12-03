import paperBackground from "../images/backgrounds/pappersark.png"
import sceneryBackground from "../images/backgrounds/scenery3.png"
import kompass from "../images/icons/kompassikon.png"
import stockholm from "../images/cities/stockholm.png"
import oslo from "../images/cities/oslo.png"
import kopenhamn from "../images/cities/kopenhamn.png"
import lund from "../images/cities/lund.png"
import helsingor from "../images/cities/helsingor.png"
import { Link, useOutletContext } from "react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight04FreeIcons } from "@hugeicons/core-free-icons"

export function HomePage() {
    const { openExplore } = useOutletContext<{ openExplore: () => void }>();

    return (
        <div className="h-screen overflow-hidden relative">
            <section 
                className="h-[60%] bg-cover bg-center"
                style={{backgroundImage: `url(${sceneryBackground})`}}
                >
                <div className="flex flex-col items-center font-play">
                    <h1 className="mt-30 text-6xl font-bold text-[#f7ecd6] drop-shadow-[0_1.2px_1.2px_rgba(0,0,0,0.8)]">Planera ditt nästa äventyr</h1>
                    <h2
                        className="mt-5 text-xl text-[#f7ecd6] drop-shadow-[0_1.2px_1.2px_rgba(0,0,0,0.8)]">
                            Upptäck skandinavien, skapa din resa och planera dina nästa steg.
                    </h2>

                </div>
            </section>
            <section
                className="absolute bottom-0 left-0 right-0 h-[50%] z-10 bg-top bg-no-repeat"
                style={{
                    backgroundImage: `url(${paperBackground})`,
                    backgroundSize: "100% 100%"
                }}
                >
                    <div className="mx-5 mt-10">
                        <div className="flex justify-between items-center font-corm">
                            <div className="flex items-center mb-5">
                                <img src={kompass} className="w-25"/>
                                <div>
                                    <h3 className="text-3xl font-bold">Populära destinationer</h3>
                                    <p className="text-xl font-semibold">Låt dig inspireras utav några av skandinaviens mest älskade platser.</p>
                                </div>
                            </div>

                            <Link to="/explore" onClick={event => {
                                event.preventDefault();
                                openExplore();
                            }} className="flex gap-1 font-bold text-xl text-[#7a4f2a] hover:text-[#7a5614]">
                                Utforska fler destinationer
                                <HugeiconsIcon icon={ArrowRight04FreeIcons} className="relative top-[3px]"/>
                            </Link>
                        </div>


                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                            <div className="relative overflow-hidden rounded-xl ring-1 ring-[#c9b28a]/70 transition group cursor-pointer hover:ring-[#d2a548]">
                                <img src={stockholm} className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                <p className="absolute bottom-3 left-3 text-white font-semibold text-lg">Stockholm</p>  
                            </div>

                            <div className="relative overflow-hidden rounded-xl ring-1 ring-[#c9b28a]/70 transition group cursor-pointer hover:ring-[#d2a548]">
                                <img src={oslo} className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                <p className="absolute bottom-3 left-3 text-white font-semibold text-lg">Oslo</p>
                            </div>

                            <div className="relative overflow-hidden rounded-xl ring-1 ring-[#c9b28a]/70 transition group cursor-pointer hover:ring-[#d2a548]">
                                <img src={kopenhamn} className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                <p className="absolute bottom-3 left-3 text-white font-semibold text-lg">Köpenhamn</p>
                            </div>

                            <div className="relative overflow-hidden rounded-xl ring-1 ring-[#c9b28a]/70 transition group cursor-pointer hover:ring-[#d2a548]">
                                <img src={lund} className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                <p className="absolute bottom-3 left-3 text-white font-semibold text-lg">Lund</p>
                            </div>

                            <div className="relative overflow-hidden rounded-xl ring-1 ring-[#c9b28a]/70 transition group cursor-pointer hover:ring-[#d2a548]">
                                <img src={helsingor} className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                            
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                <p className="absolute bottom-3 left-3 text-white font-semibold text-lg">Helsingör</p>
                            </div>
                        </div>
                    </div>   
            </section>
        </div>
    );
}

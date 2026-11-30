import trolltungan from "../images/backgrounds/trolltungan.png"
import aiView from "../images/backgrounds/Gemini_Generated_Image_fvs7psfvs7psfvs7.jpg"
import paperBackground from "../images/backgrounds/pappersark.png"
import scenery1 from "../images/backgrounds/scenery1.jpg"
import scenery2 from "../images/backgrounds/scenery2.jpg"
import scenery3 from "../images/backgrounds/scenery3.jpg"
import scenery4 from "../images/backgrounds/scenery4.jpg"
import kompass from "../images/icons/kompassikon.png"

export function HomePage() {


    return (
        <div className="h-screen overflow-hidden relative">
            <section 
                className="h-[60%] bg-cover bg-center"
                style={{backgroundImage: `url(${scenery3})`}}
                >
                <div className="flex flex-col items-center">
                    <h1 className="mt-30 text-6xl font-bold text-amber-100 drop-shadow-[0_1.2px_1.2px_rgba(0,0,0,0.8)]">Planera ditt nästa äventyr</h1>
                    <h2
                        className="mt-5 text-xl text-amber-100 drop-shadow-[0_1.2px_1.2px_rgba(0,0,0,0.8)]">
                            Upptäck skandinavien, skapa din resa och planera dina nästa steg - allt på ett ställe.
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
                    <div>
                        <div className="flex justify-between border">
                            <div className="flex">
                                <img src={kompass} className="w-10 h-10"/>
                                <h3>Populära destinationer</h3>
                            </div>
                            <p>Låt dig inspireras utav några av skandinaviens mest älskade platser.</p>
                        </div>
                        <div>
                            <div>
                                <img />
                                <p>Stadnamn här</p>
                            </div>
                            <div>
                                <img />
                                <p>Stadnamn här</p>
                            </div>
                            <div>
                                <img />
                                <p>Stadnamn här</p>
                            </div>
                            <div>
                                <img />
                                <p>Stadnamn här</p>
                            </div>
                            <div>
                                <img />
                                <p>Stadnamn här</p>
                            </div>
                        </div>
                    </div>   
            </section>
        </div>
    );
}

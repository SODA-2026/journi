import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, Check, LoaderCircle, Pencil, X } from "lucide-react";
import { Link } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { useAuth } from "../../context/AuthContext";
import compassArtwork from "../../images/icons/kompassikon.png";
import { TravelHeaderArtwork } from "../../shared/components/TravelHeaderArtwork";
import { UserAvatar } from "../../shared/components/UserAvatar";

export function ProfileCard({ overview = false }: { overview?: boolean }) {
    const { user, updateProfile, uploadPhoto, removePhoto } = useAuth();
    const [name, setName] = useState(user?.name ?? "");
    const [isEditingName, setIsEditingName] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const photoInputRef = useRef<HTMLInputElement>(null);
    const requestInProgress = useRef(false);

    if (!user) return null;

    function beginRequest() {
        if (requestInProgress.current) return false;
        requestInProgress.current = true;
        setIsSaving(true);
        setError("");
        setMessage("");
        return true;
    }

    function finishRequest() {
        requestInProgress.current = false;
        setIsSaving(false);
    }

    async function handleSaveName(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim()) {
            setError("Namn är obligatoriskt.");
            return;
        }
        if (!beginRequest()) return;
        try {
            const updated = await updateProfile({ name: name.trim() });
            setName(updated.name);
            setIsEditingName(false);
            setMessage("Ditt namn har uppdaterats.");
        } catch (err) {
            setError(
                err instanceof ApiError && err.status === 400
                    ? err.message
                    : "Kunde inte spara namnet. Försök igen.",
            );
        } finally {
            finishRequest();
        }
    }

    async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
        const photo = event.target.files?.[0];
        event.target.value = "";
        if (!photo || requestInProgress.current) return;
        setMessage("");
        if (!["image/jpeg", "image/png"].includes(photo.type) || photo.size > 2 * 1024 * 1024) {
            setError("Välj en JPG- eller PNG-bild på högst 2 MB.");
            return;
        }
        if (!beginRequest()) return;
        try {
            await uploadPhoto(photo);
        } catch (err) {
            setError(
                err instanceof ApiError && [400, 413].includes(err.status)
                    ? err.message
                    : "Kunde inte spara profilbilden. Försök igen.",
            );
        } finally {
            finishRequest();
        }
    }

    async function handleRemovePhoto() {
        if (!beginRequest()) return;
        try {
            await removePhoto();
            setMessage("Din profilbild har tagits bort.");
        } catch {
            setError("Kunde inte ta bort profilbilden. Försök igen.");
        } finally {
            finishRequest();
        }
    }

    const photoButton = (
        <>
            <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={isSaving}
                aria-label={overview ? "Byt profilbild" : "Välj ny profilbild"}
                title="Byt profilbild"
                className={`group relative shrink-0 rounded-full border-paper-soft bg-paper-soft shadow-sm transition hover:ring-4 hover:ring-[#d2a548]/50 disabled:opacity-60 ${overview ? "border-[6px]" : ""}`}
            >
                <UserAvatar
                    imageUrl={user.profileImage}
                    name={user.name}
                    className={overview ? "h-20 w-20" : "size-20 sm:size-32"}
                />
                {overview && (
                    <span className="absolute bottom-0 right-0 flex size-9 items-center justify-center rounded-full border-2 border-paper-soft bg-[#5a3b26] text-[#f4e3c0]">
                        {isSaving ? <LoaderCircle size={17} className="animate-spin" /> : <Camera size={17} />}
                    </span>
                )}
            </button>
            <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handlePhotoChange}
                aria-label="Välj profilbild"
                className="sr-only"
                tabIndex={-1}
                disabled={isSaving}
            />
        </>
    );

    if (overview) {
        return (
            <section className="paper-panel w-full rounded-2xl p-6 sm:p-8">
                <div className="flex items-center gap-4 sm:gap-6">
                    {photoButton}
                    <div className="min-w-0 flex-1">
                        <h2 className="break-words text-2xl font-bold text-[#3b2d1a] sm:text-3xl">Hej, {user.name}!</h2>
                        <p className="mt-1 text-[#77613f] sm:text-lg">Ditt nästa äventyr väntar.</p>
                    </div>
                    <Link
                        to="/profile"
                        aria-label="Redigera profil"
                        title="Redigera profil"
                        className="rounded-xl p-3 text-[#77613f] hover:bg-[#f0e2c4]/60"
                    >
                        <Pencil size={23} aria-hidden="true" />
                    </Link>
                </div>
                {message && (
                    <p role="status" className="mt-4 text-[#6b4526]">{message}</p>
                )}
                {error && (
                    <p role="alert" className="mt-4 text-[#8a2f1f]">{error}</p>
                )}
            </section>
        );
    }

    return (
        <>
            <header className="relative mb-5 overflow-hidden rounded-2xl py-3 sm:mb-6 lg:py-6">
                <TravelHeaderArtwork />
                <div className="relative z-10 max-w-3xl font-play">
                    <h1 className="text-3xl font-bold tracking-tight text-[#3b2d1a]">Min profil</h1>
                    <p className="mt-3 text-base leading-relaxed text-[#77613f]">
                        Se dina uppgifter och uppdatera ditt namn och din profilbild.
                    </p>
                </div>
            </header>
            <article className="w-full rounded-2xl paper-panel p-4 sm:p-5">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-5">
                    <div>{photoButton}</div>
                    <div className="min-w-0">
                        {isEditingName ? (
                            <form onSubmit={handleSaveName} className="mb-2 flex flex-wrap items-center gap-2">
                                <label htmlFor="profile-name" className="sr-only">Namn</label>
                                <input
                                    id="profile-name"
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    autoComplete="name"
                                    maxLength={100}
                                    required
                                    disabled={isSaving}
                                    className="min-w-0 flex-1 rounded-lg border border-[#c9b28a] px-3 py-2 text-xl text-[#3b2d1a]"
                                />
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    aria-label="Spara namn"
                                    className="rounded-lg bg-[#6b4526] p-3 text-white disabled:opacity-50"
                                >
                                    <Check size={18} aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    aria-label="Avbryt"
                                    onClick={() => {
                                        setIsEditingName(false);
                                        setName(user.name);
                                        setError("");
                                    }}
                                    className="rounded-lg p-3 text-[#77613f] hover:bg-[#f0e2c4]"
                                >
                                    <X size={18} aria-hidden="true" />
                                </button>
                            </form>
                        ) : (
                            <div className="flex items-center gap-2">
                                <h2 className="min-w-0 wrap-anywhere text-xl font-semibold tracking-tight text-[#3b2d1a]">{user.name}</h2>
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    aria-label="Redigera namn"
                                    onClick={() => {
                                        setName(user.name);
                                        setIsEditingName(true);
                                        setMessage("");
                                        setError("");
                                    }}
                                    className="shrink-0 rounded-lg p-2 text-[#77613f] hover:bg-[#f0e2c4]"
                                >
                                    <Pencil size={19} aria-hidden="true" />
                                </button>
                            </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                            <button
                                type="button"
                                onClick={() => photoInputRef.current?.click()}
                                disabled={isSaving}
                                aria-describedby="profile-photo-requirements"
                                className="py-1 text-[#6b4526] hover:underline disabled:opacity-50"
                            >
                                Byt profilbild
                            </button>
                            {user.profileImage && (
                                <button
                                    type="button"
                                    onClick={handleRemovePhoto}
                                    disabled={isSaving}
                                    aria-label="Ta bort bild"
                                    className="py-1 text-[#8a2f1f] hover:text-red-700 hover:underline disabled:opacity-50"
                                >
                                    Ta bort
                                </button>
                            )}
                        </div>
                        <p id="profile-photo-requirements" className="mt-1 text-sm font-normal text-[#77613f]">JPG / PNG · max 2 MB</p>
                    </div>
                    <img src={compassArtwork} alt="" className="hidden size-28 object-contain opacity-50 md:block" />
                </div>
                {message && <p role="status" className="mt-3 text-[#6b4526]">{message}</p>}
                {error && <p role="alert" className="mt-3 text-[#8a2f1f]">{error}</p>}
            </article>
        </>
    );
}

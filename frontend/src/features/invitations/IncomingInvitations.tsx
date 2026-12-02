import { ArrowRight, Inbox, MailOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ApiError } from "../../api/ApiClient";
import { formatDate } from "../../shared/formatDate";
import {
    getIncomingInvitations,
    respondToInvitation,
    type Invitation,
} from "./InvitationApi";

export function IncomingInvitations() {
    const [invitations, setInvitations] = useState<Invitation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [respondingInvitationId, setRespondingInvitationId] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [acceptedInvitations, setAcceptedInvitations] = useState<Invitation[]>([]);
    const [successMessage, setSuccessMessage] = useState("");
    const [visibleCount, setVisibleCount] = useState(5);
    const refreshVersion = useRef(0);
    const responseInProgress = useRef(false);

    useEffect(() => {
        let active = true;

        async function refreshInvitations() {
            if (responseInProgress.current) return;

            const version = ++refreshVersion.current;
            const isCurrent = () => active && version === refreshVersion.current;

            try {
                const data = await getIncomingInvitations();
                if (isCurrent()) {
                    setInvitations(data);
                    setError("");
                    setSuccessMessage("");
                    setAcceptedInvitations([]);
                }
            } catch {
                if (isCurrent()) {
                    setError("Kunde inte hämta inbjudningar. Ladda om sidan för att försöka igen.");
                }
            } finally {
                if (isCurrent()) {
                    setIsLoading(false);
                }
            }
        }

        void refreshInvitations();
        window.addEventListener("focus", refreshInvitations);
        return () => {
            active = false;
            window.removeEventListener("focus", refreshInvitations);
        };
    }, []);

    async function handleRespond(invitation: Invitation, accept: boolean) {
        if (responseInProgress.current) return;
        responseInProgress.current = true;
        refreshVersion.current++;
        setRespondingInvitationId(invitation.id);
        setError("");
        setSuccessMessage("");

        try {
            const result = await respondToInvitation(invitation.id, accept);
            setInvitations((current) => current.filter((item) => item.id !== invitation.id));

            if (accept) {
                setAcceptedInvitations((current) => [...current, result]);
                setSuccessMessage("Inbjudan accepterad. Resan finns nu även under Mina resor.");
            } else {
                setSuccessMessage("Inbjudan avböjd.");
            }
        } catch (responseError) {
            if (
                responseError instanceof ApiError &&
                (responseError.status === 404 || responseError.status === 409)
            ) {
                const updatedInvitations = await getIncomingInvitations().catch(() => null);
                if (updatedInvitations !== null) {
                    setInvitations(updatedInvitations);
                    setAcceptedInvitations([]);
                    setSuccessMessage("Den tidigare inbjudan gäller inte längre. Listan har uppdaterats.");
                    return;
                }
            }
            setError("Kunde inte svara på inbjudan. Ladda om sidan och försök igen.");
        } finally {
            responseInProgress.current = false;
            setRespondingInvitationId(null);
        }
    }

    return (
        <section className="min-w-0 rounded-3xl border border-[#e1e5de] bg-white p-5 shadow-sm sm:p-6" aria-labelledby="invitations-heading">
            <div className="mb-5 flex items-center gap-3">
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f0dd] text-[#134c38]"><MailOpen size={24} /></span>
                <h2 id="invitations-heading" className="text-xl font-bold text-[#134c38]">Inbjudningar till dig</h2>
            </div>
            {isLoading && <p>Laddar inbjudningar…</p>}
            {error && <p role="alert" className="text-red-700">{error}</p>}
            {successMessage && <p role="status" className="mb-4 rounded-xl border border-[#d6e1d9] bg-[#eef5f0] p-3 text-sm text-[#235e4f]">{successMessage}</p>}
            {!isLoading && !error && invitations.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[#d6ddd5] bg-[#f7f9f4] px-5 py-9 text-center">
                    <Inbox size={33} aria-hidden="true" className="mx-auto mb-4 text-[#709774]" />
                    <p className="font-medium text-[#134c38]">Du har inga väntande inbjudningar.</p>
                    <p className="mt-2 text-sm text-[#526c62]">När någon bjuder in dig till en resa visas inbjudan här.</p>
                </div>
            )}
            <ul id="incoming-invitations-list" className="flex flex-col gap-3">
                {invitations.slice(0, visibleCount).map((invitation) => (
                    <li
                        key={invitation.id}
                        className="rounded-2xl border border-[#dfe5dc] bg-[#f7f9f4] p-4 sm:p-5"
                    >
                        <h3 className="break-words text-lg font-semibold text-[#134c38]">{invitation.tripTitle}</h3>
                        <p className="mt-1 break-words text-sm text-[#526c62]">{invitation.inviterName} bjuder in dig till resan.</p>
                        <dl className="mt-4 grid gap-3 text-sm">
                            <div>
                                <dt className="font-semibold">Datum</dt>
                                <dd>
                                    {formatDate(invitation.startDate)} – {formatDate(invitation.endDate)}
                                </dd>
                            </div>
                            <div>
                                <dt className="font-semibold">Destinationer</dt>
                                <dd>
                                    <ul>
                                        {invitation.destinations.map((destination) => (
                                            <li key={destination.id}>
                                                {destination.city}, {destination.country}
                                            </li>
                                        ))}
                                    </ul>
                                    {invitation.destinations.length === 0 && (
                                        <p>Inga destinationer tillagda än.</p>
                                    )}
                                </dd>
                            </div>
                        </dl>
                        <div className="mt-4 flex flex-wrap gap-3 border-t border-[#dfe5dc] pt-4">
                            <button
                                type="button"
                                disabled={respondingInvitationId !== null}
                                onClick={() => handleRespond(invitation, true)}
                                className="min-h-11 rounded-xl bg-[#134c38] px-5 py-2 font-medium text-white hover:bg-[#103c2b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#235e4f] disabled:opacity-50"
                            >
                                Acceptera
                            </button>
                            <button
                                type="button"
                                disabled={respondingInvitationId !== null}
                                onClick={() => handleRespond(invitation, false)}
                                className="min-h-11 rounded-xl border border-[#d6ddd5] px-5 py-2 font-medium text-[#526c62] hover:bg-[#e7efea] focus-visible:outline-2 focus-visible:outline-[#235e4f] disabled:opacity-50"
                            >
                                Avböj
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
            {invitations.length > visibleCount && (
                <button type="button" aria-controls="incoming-invitations-list" aria-label="Visa fler inbjudningar till dig"
                    onClick={() => setVisibleCount(count => count + 5)}
                    className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d6ddd5] px-5 py-2 font-medium text-[#235e4f] hover:bg-[#e7efea] focus-visible:outline-2 focus-visible:outline-[#235e4f]">
                    Visa fler
                </button>
            )}
            {acceptedInvitations.map((invitation) => (
                <p key={invitation.id} className="mt-3">
                    <Link className="inline-flex items-center gap-2 rounded font-medium text-[#235e4f] underline underline-offset-4 hover:text-[#134c38] focus-visible:outline-2 focus-visible:outline-[#235e4f]" to={`/trips/${invitation.tripId}`}>
                        Öppna {invitation.tripTitle} <ArrowRight size={17} aria-hidden="true" />
                    </Link>
                </p>
            ))}
        </section>
    );
}

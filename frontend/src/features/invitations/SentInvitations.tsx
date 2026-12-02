import { ArrowRight, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { InviteUserForm } from "./InviteUserForm";
import { getSentInvitations, type SentInvitation } from "./InvitationApi";

const statusLabels: Record<SentInvitation["status"], string> = {
    PENDING: "Väntar på svar",
    ACCEPTED: "Accepterad",
    DECLINED: "Avböjd",
};

const statusColors: Record<SentInvitation["status"], string> = {
    PENDING: "bg-sky/25 text-ink",
    ACCEPTED: "bg-sky/30 text-ink",
    DECLINED: "bg-ink/10 text-muted/60",
};

type SentInvitationsProps = {
    tripId?: number;
};

export function SentInvitations({ tripId }: SentInvitationsProps) {
    const [invitations, setInvitations] = useState<SentInvitation[] | null>(null);
    const [hasError, setHasError] = useState(false);
    const [visibleCount, setVisibleCount] = useState(5);

    const requestState = useRef({ latest: 0 });

    const refresh = useCallback(async () => {
        const request = ++requestState.current.latest;
        try {
            const items = await getSentInvitations();
            if (request === requestState.current.latest) {
                setInvitations(items);
                setHasError(false);
            }
        } catch {
            if (request === requestState.current.latest) setHasError(true);
        }
    }, []);

    useEffect(() => {
        const requests = requestState.current;
        const initialLoad = setTimeout(refresh, 0);
        window.addEventListener("focus", refresh);
        return () => {
            clearTimeout(initialLoad);
            requests.latest++;
            window.removeEventListener("focus", refresh);
        };
    }, [refresh]);

    const visibleInvitations = tripId === undefined
        ? invitations
        : invitations?.filter((invitation) => invitation.tripId === tripId);

    return (
        <>
            {tripId !== undefined && <InviteUserForm tripId={tripId} onSent={refresh} />}
            <section className={tripId === undefined ? "min-w-0 rounded-3xl border border-line/15 bg-card p-5 shadow-sm sm:p-6" : "mt-6"} aria-labelledby="sent-invitations-heading">
                <div className="mb-5 flex items-center gap-3">
                    <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky/30 text-ink"><Send size={23} /></span>
                    <h2 id="sent-invitations-heading" className="text-xl font-bold text-ink">
                        {tripId === undefined ? "Inbjudningar du har skickat" : "Inbjudna till resan"}
                    </h2>
                </div>
                {hasError && <p role="alert" className="text-red-700">Kunde inte hämta skickade inbjudningar.</p>}
                {!hasError && invitations === null && <p>Laddar skickade inbjudningar…</p>}
                {!hasError && visibleInvitations?.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-line/20 bg-canvas px-5 py-9 text-center">
                        <Send size={31} aria-hidden="true" className="mx-auto mb-4 text-sky" />
                        <p className="font-medium text-ink">{tripId === undefined ? "Du har inte skickat några inbjudningar." : "Inga inbjudningar till den här resan än."}</p>
                        {tripId === undefined && <>
                            <p className="mt-2 text-sm text-muted/70">Bjud in någon från en resa du äger och börja planera tillsammans.</p>
                            <Link to="/trips" className="mt-4 inline-flex items-center gap-2 rounded text-sm font-medium text-ink underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary">Mina resor <ArrowRight size={16} aria-hidden="true" /></Link>
                        </>}
                    </div>
                )}
                {!!visibleInvitations?.length && (
                    <ul id="sent-invitations-list" className="flex flex-col gap-3">
                        {visibleInvitations.slice(0, visibleCount).map((invitation) => (
                            <li key={invitation.id} className="rounded-2xl border border-line/15 bg-canvas p-4 sm:p-5">
                                {tripId === undefined && (
                                    <Link to={`/trips/${invitation.tripId}`} className="break-words font-semibold text-ink underline underline-offset-4">
                                        {invitation.tripTitle}
                                    </Link>
                                )}
                                <p className="mt-1 break-all text-sm text-muted/70">Till {invitation.inviteeEmail}</p>
                                <p className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-medium ${statusColors[invitation.status]}`}>
                                    {invitation.status === "ACCEPTED" && invitation.participating === false
                                        ? "Accepterad — deltar inte längre"
                                        : statusLabels[invitation.status]}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
                {visibleInvitations && visibleInvitations.length > visibleCount && (
                    <button type="button" aria-controls="sent-invitations-list" aria-label="Visa fler skickade inbjudningar"
                        onClick={() => setVisibleCount(count => count + 5)}
                        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-line/20 px-5 py-2 font-medium text-ink hover:bg-sky/25 focus-visible:outline-2 focus-visible:outline-primary">
                        Visa fler
                    </button>
                )}
            </section>
        </>
    );
}

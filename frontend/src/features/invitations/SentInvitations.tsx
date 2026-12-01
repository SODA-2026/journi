import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { InviteUserForm } from "./InviteUserForm";
import { getSentInvitations, type SentInvitation } from "./InvitationApi";

const statusLabels: Record<SentInvitation["status"], string> = {
    PENDING: "Väntar på svar",
    ACCEPTED: "Accepterad",
    DECLINED: "Avböjd",
};

const statusClasses: Record<SentInvitation["status"], string> = {
    PENDING: "border-[#d6e1d9] bg-[#f4f7f3] text-[#526c62]",
    ACCEPTED: "border-[#9fb0aa] bg-[#e8efe9] text-[#1d4237]",
    DECLINED: "border-red-200 bg-red-50 text-red-700",
};

type SentInvitationsProps = {
    tripId?: number;
};

export function SentInvitations({ tripId }: SentInvitationsProps) {
    const [invitations, setInvitations] = useState<SentInvitation[] | null>(null);
    const [hasError, setHasError] = useState(false);

    const currentRequest = useRef(0);

    const refresh = useCallback(async () => {
        const request = ++currentRequest.current;
        try {
            const items = await getSentInvitations();
            if (request === currentRequest.current) {
                setInvitations(items);
                setHasError(false);
            }
        } catch {
            if (request === currentRequest.current) setHasError(true);
        }
    }, []);

    useEffect(() => {
        void refresh();
        window.addEventListener("focus", refresh);
        return () => {
            currentRequest.current++;
            window.removeEventListener("focus", refresh);
        };
    }, [refresh]);

    const visibleInvitations = tripId === undefined
        ? invitations
        : invitations?.filter((invitation) => invitation.tripId === tripId);
    const invitationCount = visibleInvitations?.length ?? 0;

    return (
        <section className="rounded-xl border border-[#d6e1d9] bg-white p-5" aria-labelledby="sent-invitations-heading">
            <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id="sent-invitations-heading" className="text-lg font-bold text-[#1d4237]">
                    {tripId === undefined ? "Inbjudningar du har skickat" : "Bjud in"}
                </h2>
                {tripId !== undefined && invitationCount > 0 && (
                    <span className="text-sm text-[#526c62]">
                        {invitationCount} {invitationCount === 1 ? "inbjuden" : "inbjudna"}
                    </span>
                )}
            </div>

            {tripId !== undefined && <InviteUserForm tripId={tripId} onSent={refresh} />}

            {hasError && (
                <p role="alert" className="mt-3 text-sm text-red-700">
                    Kunde inte hämta skickade inbjudningar.
                </p>
            )}
            {!hasError && invitations === null && (
                <p className={tripId === undefined ? "" : "mt-3 text-sm text-[#526c62]"}>
                    Laddar skickade inbjudningar…
                </p>
            )}
            {!hasError && visibleInvitations?.length === 0 && (
                <p className={tripId === undefined ? "" : "mt-3 text-sm text-[#526c62]"}>
                    {tripId === undefined
                        ? "Du har inte skickat några inbjudningar."
                        : "Inga inbjudningar till den här resan än."}
                </p>
            )}

            {!!visibleInvitations?.length && (
                <ul className="mt-4 flex flex-col divide-y divide-[#d6e1d9] border-t border-[#d6e1d9]">
                    {visibleInvitations.map((invitation) => (
                        <li
                            key={invitation.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-sm"
                        >
                            <div className="min-w-0">
                                {tripId === undefined && (
                                    <Link
                                        to={`/trips/${invitation.tripId}`}
                                        className="block truncate font-medium text-[#235e4f] underline"
                                    >
                                        {invitation.tripTitle}
                                    </Link>
                                )}
                                <p className="truncate text-[#1d4237]">
                                    Till {invitation.inviteeEmail}
                                </p>
                            </div>
                            <span
                                className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${statusClasses[invitation.status]}`}
                            >
                                {statusLabels[invitation.status]}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

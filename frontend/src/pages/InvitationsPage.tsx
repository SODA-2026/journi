import { IncomingInvitations } from "../features/invitations/IncomingInvitations";
import { SentInvitations } from "../features/invitations/SentInvitations";
import { Mail } from "lucide-react";
import { PageHeader } from "../shared/PageHeader";

export function InvitationsPage() {
    return (
        <div className="mx-auto w-full max-w-6xl text-[#3b2d1a]">
            <PageHeader
                title="Inbjudningar"
                description="Res tillsammans – här hittar du inbjudningar till dig och dem du har skickat."
                actions={
                    <span
                        aria-hidden="true"
                        className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#d2a548]/40 bg-[#5a3b26] text-[#f4e3c0] shadow-md sm:flex"
                    >
                        <Mail size={31} />
                    </span>
                }
            />
            <div className="flex flex-col gap-6">
                <IncomingInvitations />
                <SentInvitations />
            </div>
        </div>
    );
}

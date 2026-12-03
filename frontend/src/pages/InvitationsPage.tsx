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
            />
            <div className="flex flex-col gap-6">
                <IncomingInvitations />
                <SentInvitations />
            </div>
        </div>
    );
}

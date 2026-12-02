import { IncomingInvitations } from "../features/invitations/IncomingInvitations";
import { SentInvitations } from "../features/invitations/SentInvitations";
import { Mail } from "lucide-react";

export function InvitationsPage() {
    return (
        <div className="mx-auto w-full max-w-6xl text-ink">
            <header className="mb-7 flex items-start justify-between gap-5 py-2 sm:mb-9">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Inbjudningar</h1>
                    <p className="mt-3 text-muted/70 sm:text-lg">Res tillsammans – här hittar du inbjudningar till dig och dem du har skickat.</p>
                </div>
                <span aria-hidden="true" className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-ink sm:flex"><Mail size={31} /></span>
            </header>
            <div className="flex flex-col gap-6">
                <IncomingInvitations />
                <SentInvitations />
            </div>
        </div>
    );
}

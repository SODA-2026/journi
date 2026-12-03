import { TripList } from "../features/trips/components/TripList";
import { PageHeader } from "../shared/PageHeader";

export function MyTripsPage() {
    return (
        <>
            <PageHeader title="Mina resor" />
            <TripList />
        </>
    );
}

// WHat backend needs (POST /trips/create)
export interface CreateTripRequest {
    title: string;
    startDate: string;
    endDate: string;
    countryId: number;
    cityId: number;
    destinations?: TripDestinationInput[];
}

export interface TripDestinationInput {
    cityId: number;
}

export interface TripResponse {
    id: number;
    title: string;
}

export type TripFormData = CreateTripRequest;

// export interface TripFormData {
//     title: string;
//     startDate: string;
//     endDate: string;
//     countryId: number | null; // before the user has chosen, there is no value to add, durin page-reload
//     cityId: number | null ;
// }

export interface TripFormErrors {
    title?: string;
    startDate?: string;
    endDate?: string;
    countryId?: string;
    cityId?: string;
}

export interface TripSummary {
    participantCount: number;
    ownerId: number | null;
    ownerName: string | null;
    tripId: number;
    title: string;
    createdAt: string;
    startDate: string;
    endDate: string | null;
}

export interface TripDestination {
    id: number;
    city: string;
    country: string;
    cityId: number;
}

/** A trip destination reduced to what activity pickers need. */
export interface DestinationOption {
    id: number;
    label: string;
    cityId?: number;
}

export interface TripInfoType {
    ownerId: number | null;
    ownerName: string | null;
    id: number;
    title: string;
    startDate: string;
    endDate: string;
    createdAt: string;
    destinations: TripDestination[];
}

export interface TripUpdateRequest {
    title: string;
    startDate: string;
    endDate: string;
}

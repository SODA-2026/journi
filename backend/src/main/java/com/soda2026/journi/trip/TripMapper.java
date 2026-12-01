 package com.soda2026.journi.trip;

 import com.soda2026.journi.trip.dto.*;
 import com.soda2026.journi.tripDestination.TripDestinationMapper;
 import com.soda2026.journi.tripDestination.TripDestinationModel;
 import com.soda2026.journi.tripDestination.TripDestinationRepository;
 import com.soda2026.journi.tripDestination.dto.TripDestinationSummaryDTO;
 import org.springframework.stereotype.Component;

 import java.util.ArrayList;
 import java.util.List;

 @Component
 public class TripMapper {
     private final TripDestinationMapper tripDestinationMapper;

     public TripMapper(TripDestinationMapper tripDestinationMapper) {
         this.tripDestinationMapper = tripDestinationMapper;
     }

     public TripResponse toDto(TripModel trip){
         return new TripResponse(
                 trip.getId(),
                 trip.getTitle()
         );
     }

     public TripModel toEntity(CreateTripRequest createTripRequest) {

         if (createTripRequest == null) {
             return null;
         }

         TripModel trip = new TripModel();

         trip.setTitle(createTripRequest.getTitle());
         trip.setStartDate(createTripRequest.getStartDate());
         trip.setEndDate(createTripRequest.getEndDate());

         return trip;
     }

     public TripSummaryDTO toTripSummaryDTO(TripModel trip, long participantCount){
         return new TripSummaryDTO(
                 trip.getId(),
                 trip.getOwnerId(),
                 trip.getOwner() == null ? null : trip.getOwner().getName(),
                 trip.getTitle(),
                 trip.getCreatedAt(),
                 trip.getStartDate(),
                 participantCount
         );
     }

     public TripInfoDTO toTripInfoDTO(TripModel tripModel, List<TripDestinationModel> destinations, long participantCount){
         return new TripInfoDTO(
                 tripModel.getId(),
                 tripModel.getOwnerId(),
                 tripModel.getOwner() == null ? null : tripModel.getOwner().getName(),
                 tripModel.getTitle(),
                 tripModel.getStartDate(),
                 tripModel.getEndDate(),
                 tripModel.getCreatedAt(),
                 participantCount,
                 destinations.stream()
                         .map(tripDestinationMapper::toTripDestinationSummaryDTO)
                         .toList()


         );
     }

     public UpdateTripResponseDTO toUpdateTripResponseDTO(TripModel trip){
         return new UpdateTripResponseDTO(
                 trip.getTitle(),
                 trip.getStartDate(),
                 trip.getEndDate()
                 );
     }


 }

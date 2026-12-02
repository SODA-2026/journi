package com.soda2026.journi.trip;

 import com.soda2026.journi.tripEvent.TripEventService;
 import com.soda2026.journi.tripEvent.TripEventType;
 import com.soda2026.journi.trip.dto.*;
 import com.soda2026.journi.tripDestination.TripDestinationModel;
 import com.soda2026.journi.tripDestination.TripDestinationRepository;
 import com.soda2026.journi.tripDestination.TripDestinationService;
 import org.springframework.http.HttpStatus;
 import org.springframework.stereotype.Service;
 import org.springframework.transaction.annotation.Transactional;
 import org.springframework.web.server.ResponseStatusException;

 import java.time.LocalDate;
 import java.util.List;
 import java.util.Map;
 import java.util.stream.Collectors;

 @Service
 public class TripService {

     private final TripRepository tripRepository;
     private final TripDestinationService tripDestinationService;
     private final TripDestinationRepository tripDestinationRepository;
     private final TripMapper tripMapper;
     private final TripAccessService tripAccessService;
     private final TripEventService tripEventService;


     public TripService(TripRepository tripRepository, TripMapper tripMapper, TripDestinationService tripDestinationService, TripDestinationRepository tripDestinationRepository, TripAccessService tripAccessService, TripEventService tripEventService) {
         this.tripRepository = tripRepository;
         this.tripAccessService = tripAccessService;
         this.tripEventService = tripEventService;
         this.tripMapper = tripMapper;
         this.tripDestinationService = tripDestinationService;
         this.tripDestinationRepository = tripDestinationRepository;

     }

    public List<TripResponse> getAll() {
        return tripRepository.findAll().stream()
                .map(tripMapper::toDto)
                .toList();
    }

    @Transactional
    public TripResponse createTrip(CreateTripRequest createTripRequest, Long ownerId){
         validateDate(createTripRequest.getStartDate(), createTripRequest.getEndDate());
//        if(createTripRequest.getEndDate().isBefore(createTripRequest.getStartDate())) {
//            throw new ResponseStatusException(
//                    HttpStatus.BAD_REQUEST,
//                    "End date must not be before start date"
//            );
//        }

        TripModel trip = tripMapper.toEntity(createTripRequest);
        trip.setOwnerId(ownerId);

        TripModel savedTrip = tripRepository.save(trip);
        tripEventService.recordEvent(savedTrip.getId(), savedTrip.getId(), savedTrip.getTitle(), TripEventType.TRIP_CREATED, ownerId);

        if (createTripRequest.getDestinations() != null
                && !createTripRequest.getDestinations().isEmpty()) {
            for (int i = 0; i < createTripRequest.getDestinations().size(); i++) {
                var destination = createTripRequest.getDestinations().get(i);
                tripDestinationService.createDestination(
                        savedTrip,
                        destination.cityId(),
                        i
                );
            }
        } else {
            tripDestinationService.createFirstDestination(
                    savedTrip,
                    createTripRequest.getCountryId(),
                    createTripRequest.getCityId()
            );
        }

        return tripMapper.toDto(savedTrip);

    }

    @Transactional
    public void delete(Long id, Long currentUserId) {
        tripAccessService.requireTripOwnerForUpdate(id, currentUserId);
        tripRepository.deleteById(id);
    }

     @Transactional(readOnly = true)
     public List<TripSummaryDTO> findMyTrips(Long userId) {
         return summarizeTrips(tripRepository.findAllAccessibleTo(userId));
     }

     @Transactional(readOnly = true)
     public List<TripSummaryDTO> findTripsByOwnerId(Long ownerId){
         return summarizeTrips(tripRepository.findAllByOwnerIdOrderByStartDateDesc(ownerId));
     }

     private List<TripSummaryDTO> summarizeTrips(List<TripModel> trips) {
         if (trips.isEmpty()) {
             return List.of();
         }
         var memberCounts = countMembersByTripIds(trips.stream().map(TripModel::getId).toList());
         return trips.stream()
                 .map(trip -> tripMapper.toTripSummaryDTO(trip,
                         countParticipants(trip.getOwnerId(), memberCounts.getOrDefault(trip.getId(), 0L))))
                 .toList();
     }

     private Map<Long, Long> countMembersByTripIds(List<Long> tripIds) {
         return tripRepository.countMembersByTripIds(tripIds).stream()
                 .collect(Collectors.toMap(TripRepository.TripMemberCount::getTripId,
                         TripRepository.TripMemberCount::getMemberCount));
     }

     public static long countParticipants(Long ownerId, long nonOwnerMemberCount) {
         return nonOwnerMemberCount + (ownerId == null ? 0 : 1);
     }

     @Transactional(readOnly = true)
     public TripInfoDTO getTripInfo(Long tripId, Long userId){
         tripAccessService.requireTripOwnerOrMember(tripId, userId);
         TripModel trip = tripRepository.findById(tripId)
                 .orElseThrow(() -> new ResponseStatusException(
                         HttpStatus.NOT_FOUND,
                         "Hittade ingen resa" ));

         List<TripDestinationModel> destinations = tripDestinationRepository.findAllByTrip_IdOrderByOrderIndexAsc(tripId);
         return tripMapper.toTripInfoDTO(trip, destinations);
     }

     @Transactional
     public UpdateTripResponseDTO updateTrip(Long tripId, Long userId, UpdateTripRequestDTO dto){
         tripAccessService.requireTripOwnerForUpdate(tripId, userId);

         TripModel trip = tripRepository.findById(tripId)
                 .orElseThrow(()-> new ResponseStatusException(
                         HttpStatus.NOT_FOUND,
                         "Resan hittades inte"
                 ));

         validateDate(dto.startDate(), dto.endDate());
         if (!dto.startDate().equals(trip.getStartDate()) && dto.startDate().isBefore(LocalDate.now())){
             throw new ResponseStatusException(
                     HttpStatus.BAD_REQUEST,
                     "startdatumet du försöker sätta har redan varit"
             );
         }

         trip.setTitle(dto.title());
         trip.setStartDate(dto.startDate());
         trip.setEndDate(dto.endDate());

         TripModel saved = tripRepository.save(trip);
         tripEventService.recordEvent(tripId, tripId, saved.getTitle(), TripEventType.TRIP_UPDATED, userId);
         return tripMapper.toUpdateTripResponseDTO(saved);

     }

     //Metod för att kolla om startdatum är före slutdatum
     private void validateDate(LocalDate startDate, LocalDate endDate){
         if (endDate.isBefore(startDate)){
             throw new ResponseStatusException(
                     HttpStatus.BAD_REQUEST,
                     "End date must not be before start date"
             );
         }
     }
 }

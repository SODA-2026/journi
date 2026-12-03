 package com.soda2026.journi.tripActivity;

 import com.soda2026.journi.tripEvent.TripEventService;
 import com.soda2026.journi.tripEvent.TripEventType;
 import com.soda2026.journi.place.PlaceModel;
 import com.soda2026.journi.place.PlaceRepository;
 import com.soda2026.journi.trip.TripModel;
 import com.soda2026.journi.trip.TripRepository;
 import com.soda2026.journi.trip.TripAccessService;
 import com.soda2026.journi.tripActivity.TripActivityMapper;
 import com.soda2026.journi.tripActivity.TripActivityRepository;
 import com.soda2026.journi.tripActivity.dto.AddPlaceActivityDTO;
 import com.soda2026.journi.tripActivity.dto.TripActivityRequestDTO;
  import com.soda2026.journi.tripActivity.dto.UpdateActivityRequestDTO;
 import com.soda2026.journi.tripActivity.dto.TripActivityResponseDTO;
 import com.soda2026.journi.tripDestination.TripDestinationModel;
 import com.soda2026.journi.tripDestination.TripDestinationRepository;
 import com.soda2026.journi.tripDestination.TripDestinationService;
 import com.soda2026.journi.user.UserModel;
 import com.soda2026.journi.user.UserRepository;
 import org.springframework.http.HttpStatus;
 import org.springframework.http.HttpStatusCode;
 import org.springframework.stereotype.Service;
 import org.springframework.transaction.annotation.Transactional;
 import org.springframework.web.server.ResponseStatusException;
 import java.time.format.DateTimeFormatter;
 import java.util.Locale;
 import java.time.LocalDate;
 import java.util.List;

 @Service
 public class TripActivityService {
     private final TripActivityRepository repository;
     private final TripActivityMapper mapper;
     private final TripDestinationRepository tripDestinationRepository;
     private final PlaceRepository placeRepository;
     private final TripRepository tripRepository;
     private final TripDestinationService tripDestinationService;
     private final UserRepository userRepository;
     private final TripAccessService tripAccessService;
     private final TripEventService tripEventService;

     public TripActivityService(TripActivityRepository repository, TripActivityMapper mapper, TripDestinationRepository tripDestinationRepository, PlaceRepository placeRepository, TripRepository tripRepository, TripDestinationService tripDestinationService, UserRepository userRepository, TripAccessService tripAccessService, TripEventService tripEventService) {
         this.repository = repository;
         this.mapper = mapper;
         this.tripDestinationRepository = tripDestinationRepository;
         this.placeRepository = placeRepository;
         this.tripRepository = tripRepository;
         this.tripDestinationService = tripDestinationService;
         this.userRepository = userRepository;
         this.tripAccessService = tripAccessService;
         this.tripEventService = tripEventService;
     }



     @Transactional(readOnly = true)
     public TripActivityResponseDTO findById(Long id, Long userId) {
         TripActivityModel activity = repository.findById(id)
                 .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found"));

         tripAccessService.requireTripOwnerOrMember(tripIdOf(activity), userId);

         return mapper.toDto(activity);

     }

     private Long tripIdOf(TripActivityModel activityModel) {

         return activityModel.getTripDestination().getTrip().getId();
     }


     @Transactional
     public TripActivityResponseDTO createActivity(Long tripId, TripActivityRequestDTO request, Long userId){
         tripAccessService.requireTripOwnerOrMember(tripId, userId);
         TripDestinationModel destination = tripDestinationRepository
                 .findByIdAndTrip_Id(request.tripDestinationId(), tripId)
                 .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Destination not found for this trip" ));

         validateActivityDate(destination.getTrip(), request.activityDate());

         PlaceModel place = null;
         if (request.placeId() != null) {
             place = placeRepository.findById(request.placeId())
                     .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Place not found"));
         }

         TripActivityModel activity = mapper.toEntity(request, destination, place);
         activity.setCreatedBy(getCreator(userId));

         TripActivityModel saved = repository.save(activity);
         tripEventService.recordEvent(tripId, saved.getId(), saved.getName(), TripEventType.ACTIVITY_CREATED, userId);
         return mapper.toDto(saved);
     }

     private UserModel getCreator(Long userId){
         return  userRepository.findById(userId)
                 .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
     }

     private void validateActivityDate(TripModel trip, LocalDate date) {
         if (date == null) {
             return;
         }

         LocalDate start = trip.getStartDate();
         LocalDate end = trip.getEndDate();

         if (date.isBefore(start) || date.isAfter(end)) {
             DateTimeFormatter fmt = DateTimeFormatter.ofPattern("d MMMM uuuu", Locale.forLanguageTag("sv-SE"));
             throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                     "Datumet ligger utanför resan. Välj ett datum mellan "
                             + start.format(fmt) + " och " + end.format(fmt) + ".");
         }
     }

     @Transactional
     public TripActivityResponseDTO updateActivity(Long activityId, Long userId, UpdateActivityRequestDTO dto) {
         TripActivityModel activity = repository.findById(activityId)
                 .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found"));

         TripModel trip = activity.getTripDestination().getTrip();
         tripAccessService.requireTripOwnerOrMember(trip.getId(), userId);
         validateActivityDate(trip, dto.activityDate());

         mapper.updateEntity(dto, activity);
         TripActivityModel saved = repository.save(activity);
         tripEventService.recordEvent(trip.getId(), saved.getId(), saved.getName(), TripEventType.ACTIVITY_UPDATED, userId);
         return mapper.toDto(saved);
     }

     @Transactional(readOnly = true)
     public  List<TripActivityResponseDTO> getActivityForDestination(Long tripId, Long tripDestinationId, Long userId){
         tripAccessService.requireTripOwnerOrMember(tripId, userId);

         if(!tripDestinationRepository.existsByIdAndTrip_Id(tripDestinationId, tripId)){
             throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Destination not found for this trip");
         }
         return mapper.toDtos(
                 repository.findByTripDestinationIdOrderByActivityDateAscStartTimeAsc(tripDestinationId));
     }

     @Transactional
     public void delete(Long id, Long userId) {
         TripActivityModel activity = repository.findById(id)
                 .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found"));

         Long tripId = tripIdOf(activity);
         TripModel trip = tripAccessService.requireTripOwnerOrMember(tripId, userId);

         // Tillfälligt regel tills KAN-91 är klart: skaparen eller resans ägare.
         // När beslut är taget ändras bara villkoret nedan
         // createdBy kan vara null på gamla rader, då kan bara ägaren ta bort.
         boolean isCreator = activity.getCreatedBy() != null
                 && userId.equals(activity.getCreatedBy().getId());
         boolean isOwner = java.util.Objects.equals(trip.getOwnerId(), userId);

         if(!isCreator && !isOwner) {
             throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                     "You are not allowed to delete this activity");
         }
         tripEventService.recordEvent(
                 tripId,
                 activity.getId(),
                 activity.getName(),
                 TripEventType.ACTIVITY_DELETED,
                 userId
         );

         repository.deleteById(id);
     }

    @Transactional
     public void addPlaceToActivity(Long tripId, AddPlaceActivityDTO request, Long userId) {
        tripAccessService.requireTripOwnerOrMember(tripId, userId);
         PlaceModel place = placeRepository.findById(request.placeId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Place not found"
                        ));
        Long cityId = place.getCity().getId();

        TripDestinationModel destination =
                tripDestinationRepository
                        .findByTrip_IdAndCity_Id(
                                tripId,
                                cityId
                        )
                        .orElse(null);

        if(destination == null) {
            TripModel trip = tripRepository.findById(tripId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Trip not found"
                        ));

            int orderIndex =
                    tripDestinationRepository
                            .findAllByTrip_IdOrderByOrderIndexAsc(tripId)
                            .size();

            tripDestinationService.createDestination(
                    trip,
                    cityId,
                    orderIndex, userId
            );

            destination = tripDestinationRepository
                    .findByTrip_IdAndCity_Id(
                            tripId,
                            cityId
                    )
                    .orElseThrow(() ->
                            new ResponseStatusException(
                                    HttpStatus.INTERNAL_SERVER_ERROR,
                                    "Destination creation failed"
                            ));
        }

        TripActivityModel activity = new TripActivityModel();

        activity.setPlace(place);
        activity.setTripDestination(destination);
        activity.setName(place.getName());
        activity.setCreatedBy(getCreator(userId));

        TripActivityModel saved = repository.save(activity);
        tripEventService.recordEvent(tripId, saved.getId(), saved.getName(), TripEventType.ACTIVITY_CREATED, userId);
    }



 }

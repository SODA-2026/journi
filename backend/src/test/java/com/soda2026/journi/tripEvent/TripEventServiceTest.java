package com.soda2026.journi.tripEvent;

import com.soda2026.journi.trip.TripAccessService;
import com.soda2026.journi.tripMember.TripMemberEventModel;
import com.soda2026.journi.tripMember.TripMemberEventType;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class TripEventServiceTest {
    private final EntityManager entities = mock(EntityManager.class);
    private final TripEventService service = new TripEventService(entities, mock(TripAccessService.class));

    @Test
    void recordsActivityWithGeneralEntityFields() {
        service.recordEvent(10L, 20L, "Museum", TripMemberEventType.ACTIVITY_CREATED, 1L, "Owner");
        verify(entities).persist(argThat(value -> value instanceof TripMemberEventModel event
                && event.getTripId().equals(10L)
                && event.getEntityId().equals(20L)
                && event.getEntityName().equals("Museum")
                && event.getEntityType() == TripEventEntityType.ACTIVITY
                && event.getActorId().equals(1L)));
    }

    @Test
    void rejectsNonMemberTypeInLegacyMemberMethod() {
        assertThrows(IllegalArgumentException.class, () -> service.recordMemberEvent(
                10L, 20L, "Museum", TripMemberEventType.ACTIVITY_CREATED, 1L, "Owner"));
        verifyNoInteractions(entities);
    }
}

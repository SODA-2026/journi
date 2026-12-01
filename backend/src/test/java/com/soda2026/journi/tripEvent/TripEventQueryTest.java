package com.soda2026.journi.tripEvent;

import com.soda2026.journi.trip.TripAccessService;
import com.soda2026.journi.tripMember.TripMemberEventModel;
import com.soda2026.journi.tripMember.TripMemberEventType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class TripEventQueryTest {
    private final EntityManager entities = mock(EntityManager.class);
    private final TripAccessService access = mock(TripAccessService.class);
    private final TripEventService service = new TripEventService(entities, access);

    @Test
    @SuppressWarnings("unchecked")
    void filtersAndPaginatesEvents() {
        TypedQuery<TripMemberEventModel> query = mock(TypedQuery.class);
        when(entities.createQuery(anyString(), eq(TripMemberEventModel.class))).thenReturn(query);
        when(query.setFirstResult(2)).thenReturn(query);
        when(query.setMaxResults(3)).thenReturn(query);
        var event = new TripMemberEventModel(10L, 20L, "Museum", TripMemberEventType.ACTIVITY_CREATED, 1L, "Owner");
        when(query.getResultList()).thenReturn(List.of(event, event, event));
        var result = service.getEvents(10L, 1L, TripEventEntityType.ACTIVITY, 1, 2);
        verify(access).requireTripOwnerOrMember(10L, 1L);
        verify(query).setParameter("tripId", 10L);
        verify(query).setParameter("category", TripEventEntityType.ACTIVITY);
        verify(entities).createQuery(contains("event.entityType = :category"), eq(TripMemberEventModel.class));
        assertEquals(2, result.content().size());
        assertEquals("Museum", result.content().getFirst().entityName());
        assertTrue(result.hasNext());
    }

    @Test
    void rejectsOutsiderBeforeQuery() {
        doThrow(new ResponseStatusException(HttpStatus.FORBIDDEN)).when(access).requireTripOwnerOrMember(10L, 3L);
        assertThrows(ResponseStatusException.class, () -> service.getEvents(10L, 3L, null, 0, 20));
        verifyNoInteractions(entities);
    }

    @Test
    void rejectsInvalidPagination() {
        assertThrows(ResponseStatusException.class, () -> service.getEvents(10L, 1L, null, 0, 101));
        verifyNoInteractions(entities);
    }
}

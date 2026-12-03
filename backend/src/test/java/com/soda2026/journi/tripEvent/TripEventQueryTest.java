package com.soda2026.journi.tripEvent;

import com.soda2026.journi.trip.TripAccessService;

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
        TypedQuery<TripEventModel> query = mock(TypedQuery.class);
        when(entities.createQuery(anyString(), eq(TripEventModel.class))).thenReturn(query);
        when(query.setFirstResult(2)).thenReturn(query);
        when(query.setMaxResults(3)).thenReturn(query);
        var event = new TripEventModel(10L, 20L, "Museum", TripEventType.ACTIVITY_CREATED, 1L, "Owner");
        when(query.getResultList()).thenReturn(List.of(event, event, event));
        var result = service.getEvents(10L, 1L, TripEventEntityType.ACTIVITY, 1, 2);
        verify(access).requireTripOwnerOrMember(10L, 1L);
        verify(query).setParameter("tripId", 10L);
        verify(query).setParameter("category", TripEventEntityType.ACTIVITY);
        verify(entities).createQuery(contains("event.entityType = :category"), eq(TripEventModel.class));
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
    void rejectsUnauthenticatedRequestBeforeQuery() {
        doThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED))
                .when(access).requireTripOwnerOrMember(10L, null);
        var error = assertThrows(ResponseStatusException.class,
                () -> service.getEvents(10L, null, null, 0, 20));
        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
        verifyNoInteractions(entities);
    }

    @Test
    void rejectsInvalidPagination() {
        assertThrows(ResponseStatusException.class, () -> service.getEvents(10L, 1L, null, 0, 101));
        assertThrows(ResponseStatusException.class, () -> service.getEvents(10L, 1L, null, -1, 20));
        assertThrows(ResponseStatusException.class, () -> service.getEvents(10L, 1L, null, 0, 0));
        assertThrows(ResponseStatusException.class, () -> service.getEvents(10L, 1L, null, Integer.MAX_VALUE, 100));
        verifyNoInteractions(entities);
    }
}

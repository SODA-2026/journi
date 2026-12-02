package com.soda2026.journi.tripEvent;

import com.soda2026.journi.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/trips/{tripId}/events")
public class TripEventController {
    private final TripEventService service;

    public TripEventController(TripEventService service) {
        this.service = service;
    }

    @GetMapping
    public TripEventPage getEvents(@PathVariable("tripId") Long tripId,
                                   @RequestParam(name = "category", required = false) TripEventEntityType category,
                                   @RequestParam(name = "page", defaultValue = "0") int page,
                                   @RequestParam(name = "size", defaultValue = "20") int size,
                                   @AuthenticationPrincipal UserPrincipal user) {
        return service.getEvents(tripId, user == null ? null : user.getId(), category, page, size);
    }
}

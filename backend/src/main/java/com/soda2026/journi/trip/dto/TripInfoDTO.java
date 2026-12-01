package com.soda2026.journi.trip.dto;


import com.soda2026.journi.tripDestination.dto.TripDestinationSummaryDTO;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record TripInfoDTO(
        Long id,
        Long ownerId,
        String ownerName,
        String title,
        LocalDate startDate,
        LocalDate endDate,
        Instant createdAt,
        long participantCount,
        List<TripDestinationSummaryDTO> destinations

        ) {}

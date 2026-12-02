package com.soda2026.journi.tripEvent;

import java.util.List;

public record TripEventPage(List<TripEventResponse> content, int page, int size, boolean hasNext) {}

package com.soda2026.journi.tripMember.dto;

import java.util.List;

public record TripMembersResponse(List<TripMemberResponse> members, int participantCount) {}

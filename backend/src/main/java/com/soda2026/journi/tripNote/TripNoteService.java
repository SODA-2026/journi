package com.soda2026.journi.tripNote;

import com.soda2026.journi.tripEvent.TripEventService;
import com.soda2026.journi.tripEvent.TripEventType;
import com.soda2026.journi.trip.TripModel;
import com.soda2026.journi.trip.TripRepository;
import com.soda2026.journi.tripMember.TripMemberRepository;
import com.soda2026.journi.tripNote.Dto.TripNoteRequestDto;
import com.soda2026.journi.tripNote.Dto.TripNoteResponseDto;
import com.soda2026.journi.tripNote.Dto.TripNoteSummeryDto;
import com.soda2026.journi.user.UserModel;
import com.soda2026.journi.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class TripNoteService {

    private final TripNoteRepository tripNoteRepository;
    private final TripRepository tripRepository;
    private final UserRepository userRepository;
    private final TripMemberRepository tripMemberRepository;
    private final TripNoteMapper mapper;
    private final TripEventService tripEventService;

    public TripNoteService(TripNoteRepository tripNoteRepository,
                           TripRepository tripRepository,
                           UserRepository userRepository,
                           TripMemberRepository tripMemberRepository,
                           TripNoteMapper mapper, TripEventService tripEventService) {
        this.tripNoteRepository = tripNoteRepository;
        this.tripRepository = tripRepository;
        this.userRepository = userRepository;
        this.tripMemberRepository = tripMemberRepository;
        this.mapper = mapper;
        this.tripEventService = tripEventService;
    }

    @Transactional
    public TripNoteResponseDto createTripNote(Long tripId, TripNoteRequestDto dto, Long userId) {
        TripModel trip = getTripAndVerifyAccess(tripId, userId);

        UserModel author = userRepository.getReferenceById(userId);

        TripNoteModel saved = tripNoteRepository.save(mapper.toEntity(dto, trip, author));
        tripEventService.recordEvent(tripId, saved.getId(), "Anteckning", TripEventType.NOTE_CREATED, userId);
        return mapper.toDto(saved);
    }

    @Transactional
    public TripNoteResponseDto updateTripNote(Long tripId, Long noteId, TripNoteRequestDto dto, Long currentUserId) {
        TripNoteModel note = getNoteInTrip(tripId, noteId);

        boolean isAuthor = note.getAuthor() != null && note.getAuthor().getId().equals(currentUserId);
        boolean isTripOwner = java.util.Objects.equals(
                note.getTrip().getOwnerId(),
                currentUserId
        );
        boolean hasCurrentAccess = isTripOwner
                || tripMemberRepository.existsById_TripIdAndId_UserId(tripId, currentUserId);

        if (!hasCurrentAccess) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not a member of this trip");
        }

        if (!isAuthor) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to edit this note");
        }

        note.setContent(dto.getContent());
        return mapper.toDto(tripNoteRepository.save(note));
    }

    @Transactional(readOnly = true)
    public List<TripNoteSummeryDto> getAllTripNotesByTripId(Long tripId, Long userId) {
        // 1. Guard: Does the trip exist and is this user allowed to see it?
        getTripAndVerifyAccess(tripId, userId);

        // 2. Fetch: Get the raw TripNoteModel entities for this tripId from the DB
        List<TripNoteModel> notes = tripNoteRepository.findAllByTrip_IdOrderByUpdatedAtDesc(tripId);

        // 3. Transform: Convert each TripNoteModel into a TripNoteSummeryDto and return the list
        return notes.stream()
                .map(mapper::toTripNoteSummaryDto)
                .toList();
    }

    private TripModel getTripAndVerifyAccess(Long tripId, Long userId) {
        TripModel trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found"));

        boolean allowed = java.util.Objects.equals(trip.getOwnerId(), userId)
                || tripMemberRepository.existsById_TripIdAndId_UserId(trip.getId(), userId);

        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not a member of this trip");
        }

        return trip;
    }

    @Transactional
    public void delete(Long tripId, Long noteId, Long currentUserId) {
        TripNoteModel note = getNoteInTrip(tripId, noteId);

        UserModel author = note.getAuthor();
        boolean isAuthor = author != null && author.getId().equals(currentUserId);
        boolean isTripOwner = java.util.Objects.equals(note.getTrip().getOwnerId(), currentUserId);
        boolean hasCurrentAccess = isTripOwner
                || tripMemberRepository.existsById_TripIdAndId_UserId(tripId, currentUserId);

        if (!hasCurrentAccess) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not a member of this trip");
        }

        if (!isAuthor && !isTripOwner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to delete this note");
        }

        tripEventService.recordEvent(tripId, noteId, "Anteckning", TripEventType.NOTE_DELETED, currentUserId);
        tripNoteRepository.delete(note); // or tripNoteRepository.deleteById(noteId);
    }

    private TripNoteModel getNoteInTrip(Long tripId, Long noteId) {
        TripNoteModel note = tripNoteRepository.findById(noteId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip note not found"));

        if (!note.getTrip().getId().equals(tripId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip note not found");
        }

        return note;
    }
}
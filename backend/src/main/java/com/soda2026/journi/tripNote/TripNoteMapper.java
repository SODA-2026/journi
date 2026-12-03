 package com.soda2026.journi.tripNote;

 import com.soda2026.journi.tripNote.Dto.TripNoteRequestDto;
 import com.soda2026.journi.tripNote.Dto.TripNoteResponseDto;
 import com.soda2026.journi.trip.TripModel;
 import com.soda2026.journi.tripNote.Dto.TripNoteSummeryDto;
 import com.soda2026.journi.user.UserModel;
 import org.springframework.stereotype.Component;

 @Component
 public class TripNoteMapper {

     public TripNoteResponseDto toDto(TripNoteModel note){
         return new TripNoteResponseDto(
                 note.getId(),
                 note.getTrip().getId(),
                 authorId(note),
                 authorName(note),
                 note.getContent(),
                 note.getCreatedAt(),
                 note.getUpdatedAt()
         );
     }

     public TripNoteModel toEntity(TripNoteRequestDto dto, TripModel trip, UserModel author){
         return new TripNoteModel(trip, author, dto.getContent());
     }

     public TripNoteSummeryDto toTripNoteSummaryDto(TripNoteModel note) {
         return new TripNoteSummeryDto(
                 note.getId(),
                 note.getContent(),
                 note.getCreatedAt(),
                 authorId(note),
                 authorName(note)
         );
     }

     // author_id is nullable (ON DELETE SET NULL), so the author can be gone.
     private Long authorId(TripNoteModel note) {
         return note.getAuthor() == null ? null : note.getAuthor().getId();
     }

     private String authorName(TripNoteModel note) {
         return note.getAuthor() == null ? "Borttagen användare" : note.getAuthor().getName();
     }
 }

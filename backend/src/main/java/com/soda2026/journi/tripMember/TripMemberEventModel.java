package com.soda2026.journi.tripMember;

import com.soda2026.journi.tripEvent.TripEventEntityType;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Table(name = "trip_events")
public class TripMemberEventModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "trip_id", nullable = false)
    private Long tripId;

    @Column(name = "entity_name", nullable = false)
    private String entityName;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "event_type", nullable = false, length = 32)
    private TripMemberEventType eventType = TripMemberEventType.MEMBER_LEFT;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "entity_type", nullable = false, length = 32)
    private TripEventEntityType entityType = TripEventEntityType.MEMBER;

    @Column(name = "actor_id")
    private Long actorId;

    @Column(name = "actor_name")
    private String actorName;

    @Column(name = "entity_id")
    private Long entityId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected TripMemberEventModel() {
    }

    public TripMemberEventModel(Long tripId, String entityName) {
        this.tripId = tripId;
        this.entityName = entityName;
    }

    public TripMemberEventModel(
            Long tripId,
            Long entityId,
            String entityName,
            TripMemberEventType eventType,
            Long actorId,
            String actorName
    ) {
        this(tripId, entityName);
        this.entityId = entityId;
        this.eventType = eventType;
        this.entityType = eventType.getEntityType();
        this.actorId = actorId;
        this.actorName = actorName;
    }

    public Long getId() {
        return id;
    }

    public Long getTripId() {
        return tripId;
    }

    public TripEventEntityType getEntityType() {
        return entityType;
    }

    public String getEntityName() {
        return entityName;
    }

    public Long getEntityId() {
        return entityId;
    }

    // Compatibility accessors for the existing member-history API.
    public String getMemberName() {
        return entityName;
    }

    public TripMemberEventType getEventType() {
        return eventType;
    }

    public Long getActorId() {
        return actorId;
    }

    public String getActorName() {
        return actorName;
    }

    public Long getMemberId() {
        return entityId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

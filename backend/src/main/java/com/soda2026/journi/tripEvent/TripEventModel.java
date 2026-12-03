package com.soda2026.journi.tripEvent;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Table(name = "trip_events")
public class TripEventModel {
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
    private TripEventType eventType = TripEventType.MEMBER_LEFT;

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

    protected TripEventModel() {
    }

    public TripEventModel(Long tripId, String entityName) {
        this.tripId = tripId;
        this.entityName = entityName;
    }

    public TripEventModel(
            Long tripId,
            Long entityId,
            String entityName,
            TripEventType eventType,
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

    public TripEventType getEventType() {
        return eventType;
    }

    public Long getActorId() {
        return actorId;
    }

    public String getActorName() {
        return actorName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

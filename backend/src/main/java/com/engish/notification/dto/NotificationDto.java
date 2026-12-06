package com.engish.notification.dto;

import java.time.Instant;
import java.util.UUID;

import com.engish.notification.entity.Notification;

public record NotificationDto(Long id, String type, UUID sessionId, String title, String body, boolean read, Instant createdAt) {
    public static NotificationDto from(Notification n) {
        return new NotificationDto(n.getId(), n.getType(), n.getSessionId(), n.getTitle(), n.getBody(), n.getReadAt() != null, n.getCreatedAt());
    }
}
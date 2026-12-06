package com.engish.notification.dto;

import java.util.List;

/** unreadCount covers all of the user's notifications, not just this page. */
public record NotificationsDto(long unreadCount, List<NotificationDto> items, int page, int size, long totalElements, boolean hasNext) {
}
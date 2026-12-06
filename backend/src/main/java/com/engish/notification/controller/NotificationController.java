package com.engish.notification.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.engish.auth.security.AuthUser;
import com.engish.notification.dto.NotificationsDto;
import com.engish.notification.service.NotificationService;
import com.engish.notification.sse.NotificationHub;



@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notifications")
public class NotificationController {
    private final NotificationService service;
    private final NotificationHub hub;

    public NotificationController(NotificationService service, NotificationHub hub) {
        this.service = service;
        this.hub = hub;
    }

    @GetMapping
    @Operation(summary = "List notifications (paged)", description = "Newest first. Defaults to the latest 30; size is capped at 50.")
    public NotificationsDto list(@AuthenticationPrincipal AuthUser user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        return service.list(user.id(), page, size);
    }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        service.markRead(user.id(), id);
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@AuthenticationPrincipal AuthUser user) {
        service.markAllRead(user.id());
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@AuthenticationPrincipal AuthUser user, HttpServletResponse response) {
        response.setHeader("X-Accel-Buffering", "no"); // tells Nginx not to buffer the stream
        response.setHeader("Cache-Control", "no-cache, no-transform");
        return hub.open(user.id());
    }
}
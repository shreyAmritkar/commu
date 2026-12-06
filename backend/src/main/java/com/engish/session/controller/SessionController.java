package com.engish.session.controller;

import com.engish.auth.security.AuthUser;
import com.engish.common.dto.PageResponse;
import com.engish.session.dto.*;
import com.engish.session.entity.SessionStatus;
import com.engish.session.service.SessionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/sessions")
@Tag(name = "Sessions", description = "Practice conversations owned by the signed-in user")
public class SessionController {
    private final SessionService service;

    public SessionController(SessionService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Start a session", description = "Generates the character's opening line, then stores the session.")
    public SessionDto create(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody CreateSessionRequest request) {
        return service.create(request, user.id());
    }

    @GetMapping("/history")
    @Operation(summary = "List your sessions (paged)", description = "Newest first. size is capped at 50.")
    public PageResponse<SessionSummaryDto> history(@AuthenticationPrincipal AuthUser user,
                                                   @Parameter(description = "Zero-based page") @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "10") int size,
                                                   @Parameter(description = "Optional filter") @RequestParam(required = false) SessionStatus status) {
        return service.history(user.id(), status, page, size);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one session with its transcript")
    public SessionDto get(@PathVariable UUID id, @AuthenticationPrincipal AuthUser user) {
        return service.get(id, user.id());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a session", description = "Also deletes its transcript, feedback and alternative replies. 409 while feedback is being generated.")
    public void delete(@PathVariable UUID id, @AuthenticationPrincipal AuthUser user) {
        service.delete(id, user.id());
    }
}